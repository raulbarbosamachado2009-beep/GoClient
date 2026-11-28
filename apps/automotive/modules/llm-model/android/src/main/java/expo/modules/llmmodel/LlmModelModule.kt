package expo.modules.llmmodel

import android.app.ActivityManager
import android.content.Context
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileNotFoundException

/**
 * Modelo de IA offline do Lucas, que vem dentro do APK (assets/models/). O llama.cpp precisa
 * de um arquivo de verdade, então na primeira vez (e a cada versão nova do app) o modelo é
 * copiado dos assets para a pasta interna do app. Também diz quanta RAM o aparelho tem, para
 * o app decidir se o modelo cabe.
 */
class LlmModelModule : Module() {
  private fun context(): Context =
    appContext.reactContext ?: throw IllegalStateException("O app ainda não está pronto.")

  override fun definition() = ModuleDefinition {
    Name("LlmModel")

    Function("totalMemory") {
      val am = context().getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
      val info = ActivityManager.MemoryInfo()
      am.getMemoryInfo(info)
      info.totalMem.toDouble()
    }

    Function("availableMemory") {
      val am = context().getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
      val info = ActivityManager.MemoryInfo()
      am.getMemoryInfo(info)
      info.availMem.toDouble()
    }

    Function("hasBundledModel") { name: String ->
      try {
        context().assets.open("models/$name").use { true }
      } catch (e: FileNotFoundException) {
        false
      }
    }

    /** Caminho do modelo pronto para o llama.cpp (copia dos assets se preciso); null = não veio no APK. */
    AsyncFunction("prepare") { name: String ->
      val ctx = context()
      val dir = File(ctx.filesDir, "models").apply { mkdirs() }
      val out = File(dir, name)
      val marker = File(dir, "$name.version")
      val version = ctx.packageManager.getPackageInfo(ctx.packageName, 0).lastUpdateTime.toString()
      if (out.exists() && marker.exists() && marker.readText() == version) return@AsyncFunction out.absolutePath
      // Modelos de versões antigas do app (outro nome) só ocupam espaço.
      dir.listFiles()?.forEach { f -> if (f.name != name && !f.name.startsWith("$name.")) f.delete() }
      val tmp = File(dir, "$name.tmp")
      try {
        ctx.assets.open("models/$name").use { input ->
          tmp.outputStream().use { output -> input.copyTo(output, 1 shl 20) }
        }
      } catch (e: FileNotFoundException) {
        tmp.delete()
        return@AsyncFunction null
      }
      out.delete()
      if (!tmp.renameTo(out)) throw IllegalStateException("Não consegui preparar o modelo offline.")
      marker.writeText(version)
      out.absolutePath
    }
  }
}
