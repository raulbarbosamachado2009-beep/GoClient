package expo.modules.displaycutout

import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Onde fica a câmera (recorte da tela) do aparelho: o app usa isso para a ilha dinâmica não
 * ficar atrás da câmera. Medidas em dp, a partir do canto de cima à esquerda da tela.
 */
class DisplayCutoutModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("DisplayCutout")

    Function("info") {
      val ctx = appContext.reactContext
      val dm = ctx?.resources?.displayMetrics
      val density = dm?.density ?: 1f
      val rects = mutableListOf<Map<String, Double>>()
      val activity = appContext.currentActivity
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        val cutout = activity?.window?.decorView?.rootWindowInsets?.displayCutout
        cutout?.boundingRects?.forEach { r ->
          rects.add(
            mapOf(
              "left" to (r.left / density).toDouble(),
              "top" to (r.top / density).toDouble(),
              "right" to (r.right / density).toDouble(),
              "bottom" to (r.bottom / density).toDouble(),
            ),
          )
        }
      }
      mapOf(
        "rects" to rects,
        "widthDp" to ((dm?.widthPixels ?: 0) / density).toDouble(),
        "manufacturer" to Build.MANUFACTURER,
        "brand" to Build.BRAND,
        "model" to Build.MODEL,
        "sdk" to Build.VERSION.SDK_INT,
      )
    }
  }
}
