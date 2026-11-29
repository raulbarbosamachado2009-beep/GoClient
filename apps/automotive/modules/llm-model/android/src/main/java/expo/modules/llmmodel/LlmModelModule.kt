package expo.modules.llmmodel

import android.app.ActivityManager
import android.content.Context
import android.os.Build
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/**
 * Modelo de IA offline do Lucas (Qwen 0,5B, ~390 MB). Desde 29/11/2026 ele não vem mais dentro
 * do APK: é baixado depois de instalar (Ajustes → Lucas → "Lucas sem internet") e fica na pasta
 * interna do app (`filesDir/models`), que o Android apaga junto quando o app é desinstalado.
 *
 * - O download continua de onde parou (cabeçalho Range) se a internet cair ou o app fechar.
 * - No fim, o arquivo inteiro é conferido pelo SHA-256 do manifesto antes de ser usado; um
 *   arquivo `<nome>.ok` com o SHA-256 marca o modelo como pronto.
 * - Quem já tinha a versão antiga (modelo dentro do APK) já tem a cópia na pasta do app: ela é
 *   conferida pelo SHA-256 e aproveitada, sem baixar de novo.
 * - Também diz quanta RAM o aparelho tem e se ele é 64 bits, para o app decidir se o modelo cabe.
 */
class LlmModelModule : Module() {
  @Volatile private var cancelled = false
  @Volatile private var running = false

  private fun context(): Context =
    appContext.reactContext ?: throw IllegalStateException("O app ainda não está pronto.")

  private fun dir(): File = File(context().filesDir, "models").apply { mkdirs() }

  private fun memory(): ActivityManager.MemoryInfo {
    val am = context().getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
    return ActivityManager.MemoryInfo().also { am.getMemoryInfo(it) }
  }

  private fun sha256(file: File, onProgress: (Long) -> Unit): String {
    val md = MessageDigest.getInstance("SHA-256")
    val buf = ByteArray(1 shl 20)
    var done = 0L
    var last = 0L
    file.inputStream().use { input ->
      while (true) {
        if (cancelled) throw InterruptedException("cancelado")
        val n = input.read(buf)
        if (n < 0) break
        md.update(buf, 0, n)
        done += n
        if (done - last >= 8L shl 20) {
          last = done
          onProgress(done)
        }
      }
    }
    return md.digest().joinToString("") { "%02x".format(it) }
  }

  /** Baixa `url` para `part`, continuando do tamanho atual. Volta true se terminou. */
  private fun fetch(url: String, part: File, size: Long, emit: (String, Long) -> Unit): Boolean {
    var start = if (part.exists()) part.length() else 0L
    if (start > size) {
      part.delete()
      start = 0L
    }
    if (start == size) return true
    val conn = (URL(url).openConnection() as HttpURLConnection).apply {
      instanceFollowRedirects = true
      connectTimeout = 20_000
      readTimeout = 30_000
      setRequestProperty("User-Agent", "GoClient-Automotive")
      if (start > 0) setRequestProperty("Range", "bytes=$start-")
    }
    try {
      val code = conn.responseCode
      if (code == 416) {
        // O servidor diz que já temos tudo (ou a parte salva é de outro arquivo): recomeça.
        part.delete()
        return false
      }
      if (code != 200 && code != 206) throw IOException("HTTP $code")
      // 200 = o servidor ignorou o Range: recomeça do zero.
      val append = code == 206 && start > 0
      var got = if (append) start else 0L
      conn.inputStream.use { input ->
        FileOutputStream(part, append).use { out ->
          val buf = ByteArray(256 * 1024)
          var last = 0L
          while (true) {
            if (cancelled) throw InterruptedException("cancelado")
            val n = input.read(buf)
            if (n < 0) break
            out.write(buf, 0, n)
            got += n
            if (got - last >= 1L shl 20) {
              last = got
              emit("downloading", got)
            }
          }
        }
      }
      emit("downloading", got)
      return got >= size
    } finally {
      conn.disconnect()
    }
  }

  override fun definition() = ModuleDefinition {
    Name("LlmModel")
    Events("onModelProgress")

    Function("totalMemory") { memory().totalMem.toDouble() }

    Function("availableMemory") { memory().availMem.toDouble() }

    /** O llama.cpp do app só tem bibliotecas de 64 bits. */
    Function("is64Bit") { Build.SUPPORTED_64_BIT_ABIS.isNotEmpty() }

    /** Espaço livre na pasta interna do app, em bytes. */
    Function("freeSpace") { dir().usableSpace.toDouble() }

    /** Caminho do modelo já baixado e conferido; null se ainda não está pronto. */
    Function("modelPath") { name: String ->
      val out = File(dir(), name)
      val ok = File(dir(), "$name.ok")
      if (out.exists() && ok.exists()) out.absolutePath else null
    }

    /** Bytes já baixados (para mostrar a barra ao abrir os Ajustes no meio de um download). */
    Function("partialSize") { name: String ->
      val part = File(dir(), "$name.part")
      if (part.exists()) part.length().toDouble() else 0.0
    }

    Function("isDownloading") { running }

    /** Pausa o download (o que já veio fica salvo para continuar depois). */
    Function("cancel") { cancelled = true }

    /** Apaga o modelo e qualquer download pela metade. */
    Function("remove") { name: String ->
      cancelled = true
      dir().listFiles()?.forEach { f -> if (f.name == name || f.name.startsWith("$name.")) f.delete() }
    }

    /**
     * Baixa o modelo (tentando cada endereço em ordem, com novas tentativas), confere o SHA-256 e
     * devolve o caminho. Rejeita com "cancelled" se foi pausado.
     */
    AsyncFunction("download") { name: String, urls: List<String>, sha: String, size: Double, promise: Promise ->
      if (running) {
        promise.reject("busy", "O download já está em andamento.", null)
        return@AsyncFunction
      }
      running = true
      cancelled = false
      Thread {
        val total = size.toLong()
        val expected = sha.lowercase()
        val emit = { state: String, received: Long ->
          sendEvent("onModelProgress", mapOf("state" to state, "received" to received.toDouble(), "total" to size))
        }
        try {
          val d = dir()
          val out = File(d, name)
          val ok = File(d, "$name.ok")
          val part = File(d, "$name.part")
          // Restos de versões antigas (outros nomes ou o marcador do modelo que vinha no APK).
          d.listFiles()?.forEach { f ->
            if (f.name != name && !f.name.startsWith("$name.")) f.delete()
          }
          File(d, "$name.version").delete()
          File(d, "$name.tmp").delete()

          if (out.exists() && ok.exists() && ok.readText().trim() == expected) {
            promise.resolve(out.absolutePath)
            return@Thread
          }
          ok.delete()
          // Cópia que veio do APK antigo: aproveita se for o mesmo arquivo.
          if (out.exists() && out.length() == total) {
            emit("verifying", 0)
            if (sha256(out) { emit("verifying", it) } == expected) {
              ok.writeText(expected)
              emit("ready", total)
              promise.resolve(out.absolutePath)
              return@Thread
            }
          }
          out.delete()

          if (d.usableSpace + part.length() < total + (50L shl 20))
            throw IOException("Sem espaço")

          var done = false
          var lastError: Exception? = null
          for (attempt in 0 until 4) {
            for (url in urls) {
              if (cancelled) throw InterruptedException("cancelado")
              try {
                if (fetch(url, part, total, emit)) {
                  done = true
                  break
                }
              } catch (e: InterruptedException) {
                throw e
              } catch (e: Exception) {
                lastError = e
              }
            }
            if (done) break
            Thread.sleep(2_000L * (attempt + 1))
          }
          if (!done) throw lastError ?: IOException("Download incompleto")

          emit("verifying", 0)
          if (sha256(part) { emit("verifying", it) } != expected) {
            part.delete()
            throw IOException("Arquivo corrompido")
          }
          if (!part.renameTo(out)) throw IOException("Não consegui salvar o modelo")
          ok.writeText(expected)
          emit("ready", total)
          promise.resolve(out.absolutePath)
        } catch (e: InterruptedException) {
          promise.reject("cancelled", "Download pausado.", null)
        } catch (e: Exception) {
          promise.reject("failed", e.message ?: "Falha no download", e)
        } finally {
          running = false
        }
      }.start()
    }
  }
}
