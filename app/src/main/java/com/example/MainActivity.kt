package com.example

import android.app.Activity
import android.os.Bundle
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.Calculate
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.SwapHoriz
import androidx.compose.material.icons.outlined.Build
import androidx.compose.material.icons.outlined.Calculate
import androidx.compose.material.icons.outlined.PrivacyTip
import androidx.compose.material.icons.outlined.SwapHoriz
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.ui.PrivacyPolicyDialog
import com.example.ui.SearxTab
import com.example.ui.SearxViewModel
import com.example.ui.SearxWebView
import com.example.ui.theme.SearxTheme

class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    setContent {
      SearxAppScreen()
    }
  }
}

private data class NavDestination(
  val tab: SearxTab,
  val labelRes: Int,
  val selectedIcon: ImageVector,
  val unselectedIcon: ImageVector,
  val testTag: String,
)

private val destinations = listOf(
  NavDestination(
    tab = SearxTab.CALCULATOR,
    labelRes = R.string.nav_calculator,
    selectedIcon = Icons.Filled.Calculate,
    unselectedIcon = Icons.Outlined.Calculate,
    testTag = "nav_calculator",
  ),
  NavDestination(
    tab = SearxTab.CONVERTER,
    labelRes = R.string.nav_converter,
    selectedIcon = Icons.Filled.SwapHoriz,
    unselectedIcon = Icons.Outlined.SwapHoriz,
    testTag = "nav_converter",
  ),
  NavDestination(
    tab = SearxTab.UTILITIES,
    labelRes = R.string.nav_utilities,
    selectedIcon = Icons.Filled.Build,
    unselectedIcon = Icons.Outlined.Build,
    testTag = "nav_utilities",
  ),
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SearxAppScreen(viewModel: SearxViewModel = viewModel()) {
  val uiState by viewModel.uiState.collectAsStateWithLifecycle()
  val context = LocalContext.current
  var webView by remember { mutableStateOf<WebView?>(null) }

  BackHandler {
    val wv = webView
    if (wv != null) {
      wv.evaluateJavascript("window.SearxApp ? window.SearxApp.handleBack() : 'exit';") { rawResult ->
        val cleaned = rawResult?.trim('"')
        when (cleaned) {
          "handled" -> Unit
          "navigate_home" -> viewModel.selectTab(SearxTab.CALCULATOR)
          else -> (context as? Activity)?.finish()
        }
      }
    } else if (uiState.activeTab != SearxTab.CALCULATOR) {
      viewModel.selectTab(SearxTab.CALCULATOR)
    } else {
      (context as? Activity)?.finish()
    }
  }

  SearxTheme(darkTheme = uiState.isDarkTheme) {
    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
      val useNavRail = maxWidth >= 600.dp

      Scaffold(
        modifier = Modifier.fillMaxSize(),
        containerColor = MaterialTheme.colorScheme.background,
        contentWindowInsets = WindowInsets.safeDrawing,
        topBar = {
          TopAppBar(
            colors = TopAppBarDefaults.topAppBarColors(
              containerColor = MaterialTheme.colorScheme.surface,
              titleContentColor = MaterialTheme.colorScheme.onSurface,
            ),
            title = {
              Row(verticalAlignment = Alignment.CenterVertically) {
                Image(
                  painter = painterResource(id = R.drawable.searx_logo_1796177444414),
                  contentDescription = stringResource(R.string.app_name),
                  contentScale = ContentScale.Crop,
                  modifier = Modifier
                    .size(32.dp)
                    .clip(RoundedCornerShape(8.dp)),
                )
                Spacer(modifier = Modifier.width(10.dp))
                Column {
                  Text(
                    text = stringResource(R.string.app_name),
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                  )
                  Text(
                    text = stringResource(R.string.app_tagline),
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                  )
                }
              }
            },
            actions = {
              IconButton(
                onClick = { viewModel.toggleTheme() },
                modifier = Modifier.testTag("theme_toggle_button"),
              ) {
                Icon(
                  imageVector = if (uiState.isDarkTheme) Icons.Filled.LightMode else Icons.Filled.DarkMode,
                  contentDescription = stringResource(R.string.action_toggle_theme),
                )
              }
              IconButton(
                onClick = { viewModel.setPrivacyDialogVisible(true) },
                modifier = Modifier.testTag("privacy_info_button"),
              ) {
                Icon(
                  imageVector = Icons.Outlined.PrivacyTip,
                  contentDescription = stringResource(R.string.action_privacy_info),
                )
              }
            },
          )
        },
        bottomBar = {
          if (!useNavRail) {
            NavigationBar(
              containerColor = MaterialTheme.colorScheme.surface,
              windowInsets = WindowInsets.navigationBars,
            ) {
              destinations.forEach { dest ->
                val selected = uiState.activeTab == dest.tab
                NavigationBarItem(
                  selected = selected,
                  onClick = { viewModel.selectTab(dest.tab) },
                  icon = {
                    Icon(
                      imageVector = if (selected) dest.selectedIcon else dest.unselectedIcon,
                      contentDescription = stringResource(dest.labelRes),
                    )
                  },
                  label = { Text(stringResource(dest.labelRes)) },
                  modifier = Modifier.testTag(dest.testTag),
                )
              }
            }
          }
        },
      ) { innerPadding ->
        Row(
          modifier = Modifier
            .fillMaxSize()
            .padding(innerPadding),
        ) {
          if (useNavRail) {
            NavigationRail(
              containerColor = MaterialTheme.colorScheme.surface,
              modifier = Modifier
                .fillMaxHeight()
                .windowInsetsPadding(WindowInsets.navigationBars),
            ) {
              destinations.forEach { dest ->
                val selected = uiState.activeTab == dest.tab
                NavigationRailItem(
                  selected = selected,
                  onClick = { viewModel.selectTab(dest.tab) },
                  icon = {
                    Icon(
                      imageVector = if (selected) dest.selectedIcon else dest.unselectedIcon,
                      contentDescription = stringResource(dest.labelRes),
                    )
                  },
                  label = { Text(stringResource(dest.labelRes)) },
                  modifier = Modifier.testTag(dest.testTag),
                )
              }
            }
          }

          SearxWebView(
            activeTab = uiState.activeTab,
            isDarkTheme = uiState.isDarkTheme,
            onWebViewReady = { webView = it },
            modifier = Modifier.fillMaxSize(),
          )
        }
      }

      if (uiState.showPrivacyDialog) {
        PrivacyPolicyDialog(
          onDismiss = { viewModel.setPrivacyDialogVisible(false) },
        )
      }
    }
  }
}
