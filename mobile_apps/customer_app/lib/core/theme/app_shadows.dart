import 'package:flutter/material.dart';

import 'app_colors.dart';

/// Soft elevation styles matching Figma card chrome.
class AppShadows {
  AppShadows._();

  static List<BoxShadow> get card => const [
        BoxShadow(
          color: AppColors.shadowTint,
          blurRadius: 30,
          offset: Offset(0, 10),
        ),
      ];

  static List<BoxShadow> get soft => const [
        BoxShadow(
          color: AppColors.shadowTint,
          blurRadius: 16,
          offset: Offset(0, 6),
        ),
      ];
}
