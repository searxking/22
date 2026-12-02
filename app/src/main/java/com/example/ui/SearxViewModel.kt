package com.example.ui

import android.app.Application
import android.content.Context
import android.content.res.Configuration
import androidx.lifecycle.AndroidViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

enum class SearxTab(val jsKey: String) {
  CALCULATOR("calculator"),
  CONVERTER("converter"),
  UTILITIES("utilities"),
}

data class SearxUiState(
  val activeTab: SearxTab = SearxTab.CALCULATOR,
  val isDarkTheme: Boolean = true,
  val showPrivacyDialog: Boolean = false,
)

class SearxViewModel(application: Application) : AndroidViewModel(application) {
  private val prefs = application.getSharedPreferences("searx_prefs", Context.MODE_PRIVATE)

  private val systemDarkDefault =
    (application.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
      Configuration.UI_MODE_NIGHT_YES

  private val _uiState =
    MutableStateFlow(
      SearxUiState(
        isDarkTheme = prefs.getBoolean("dark_theme", systemDarkDefault)
      )
    )
  val uiState: StateFlow<SearxUiState> = _uiState.asStateFlow()

  fun selectTab(tab: SearxTab) {
    _uiState.update { it.copy(activeTab = tab) }
  }

  fun toggleTheme() {
    _uiState.update { state ->
      val nextDark = !state.isDarkTheme
      prefs.edit().putBoolean("dark_theme", nextDark).apply()
      state.copy(isDarkTheme = nextDark)
    }
  }

  fun setPrivacyDialogVisible(visible: Boolean) {
    _uiState.update { it.copy(showPrivacyDialog = visible) }
  }
}
