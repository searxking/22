package com.example.ui

import android.annotation.SuppressLint
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import com.example.R
import java.io.IOException

private const val ASSET_HOST = "appassets.androidplatform.net"
private const val ENTRY_URL = "https://$ASSET_HOST/assets/index.html"

class SearxAndroidBridge(private val context: Context) {
  @JavascriptInterface
  fun copyText(text: String) {
    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
    clipboard?.setPrimaryClip(ClipData.newPlainText("SEARX Result", text))
    Toast.makeText(context, context.getString(R.string.copied_to_clipboard), Toast.LENGTH_SHORT).show()
  }

  @JavascriptInterface
  fun showToast(message: String) {
    Toast.makeText(context, message, Toast.LENGTH_SHORT).show()
  }
}

private fun mimeTypeForPath(path: String): String =
  when {
    path.endsWith(".html", ignoreCase = true) -> "text/html"
    path.endsWith(".css", ignoreCase = true) -> "text/css"
    path.endsWith(".js", ignoreCase = true) -> "application/javascript"
    path.endsWith(".svg", ignoreCase = true) -> "image/svg+xml"
    path.endsWith(".png", ignoreCase = true) -> "image/png"
    path.endsWith(".json", ignoreCase = true) -> "application/json"
    else -> "application/octet-stream"
  }

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun SearxWebView(
  activeTab: SearxTab,
  isDarkTheme: Boolean,
  onWebViewReady: (WebView) -> Unit,
  modifier: Modifier = Modifier,
) {
  val context = LocalContext.current
  var isPageLoaded by remember { mutableStateOf(false) }
  var webViewRef by remember { mutableStateOf<WebView?>(null) }

  LaunchedEffect(isPageLoaded, activeTab, isDarkTheme) {
    val wv = webViewRef
    if (isPageLoaded && wv != null) {
      val themeStr = if (isDarkTheme) "dark" else "light"
      wv.evaluateJavascript(
        "window.SearxApp && (window.SearxApp.setTheme('$themeStr'), window.SearxApp.setTab('${activeTab.jsKey}'));",
        null,
      )
    }
  }

  DisposableEffect(Unit) {
    onDispose {
      webViewRef?.destroy()
      webViewRef = null
    }
  }

  AndroidView(
    modifier = modifier,
    factory = { ctx ->
      WebView(ctx).apply {
        setBackgroundColor(android.graphics.Color.TRANSPARENT)
        settings.apply {
          javaScriptEnabled = true
          domStorageEnabled = true
          allowFileAccess = false
          allowContentAccess = false
          mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
          setSupportZoom(false)
          builtInZoomControls = false
          displayZoomControls = false
          useWideViewPort = true
          loadWithOverviewMode = true
        }
        addJavascriptInterface(SearxAndroidBridge(ctx.applicationContext), "SearxAndroid")
        webViewClient =
          object : WebViewClient() {
            override fun shouldInterceptRequest(
              view: WebView?,
              request: WebResourceRequest?,
            ): WebResourceResponse? {
              val uri = request?.url ?: return null
              if (uri.host != ASSET_HOST) return null
              val rawPath = uri.path ?: return null
              val relative = rawPath.removePrefix("/assets/").trimStart('/')
              if (relative.isEmpty() || relative.contains("..")) return null
              return try {
                val stream = ctx.assets.open("web/$relative")
                WebResourceResponse(mimeTypeForPath(relative), "UTF-8", stream)
              } catch (_: IOException) {
                null
              }
            }

            override fun shouldOverrideUrlLoading(
              view: WebView?,
              request: WebResourceRequest?,
            ): Boolean {
              val uri: Uri = request?.url ?: return true
              if (uri.host == ASSET_HOST) return false
              runCatching {
                ctx.startActivity(Intent(Intent.ACTION_VIEW, uri))
              }
              return true
            }

            override fun onPageFinished(view: WebView?, url: String?) {
              super.onPageFinished(view, url)
              isPageLoaded = true
              val themeStr = if (isDarkTheme) "dark" else "light"
              view?.evaluateJavascript(
                "window.SearxApp && (window.SearxApp.setTheme('$themeStr'), window.SearxApp.setTab('${activeTab.jsKey}'));",
                null,
              )
            }
          }
        loadUrl(ENTRY_URL)
        webViewRef = this
        onWebViewReady(this)
      }
    },
  )
}
