import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'app.dart';
import 'core/config/app_config.dart';
import 'core/push/push_bootstrap.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
  ]);
  debugPrint(
    '[CaptainTruck] API_BASE_URL=${AppConfig.apiBaseUrl} '
    'apiRoot=${AppConfig.apiRoot} realtime=${AppConfig.realtimeUrl}',
  );
  final pushTokenSource = await PushBootstrap.createTokenSource();
  runApp(CaptainTruckCustomerApp(pushTokenSource: pushTokenSource));
}
