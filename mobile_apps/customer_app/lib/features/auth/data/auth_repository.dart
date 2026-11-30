import '../../../core/auth/token_storage.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_exception.dart';
import 'auth_models.dart';

class AuthRepository {
  AuthRepository({
    required this.client,
    required this.tokenStorage,
  });

  final ApiClient client;
  final TokenStorage tokenStorage;

  Future<AuthSession> register({
    required String email,
    required String password,
    required String fullName,
    String? phone,
  }) async {
    final envelope = await client.postEnvelope<AuthSession>(
      '/auth/register',
      data: {
        'email': email.trim(),
        'password': password,
        'fullName': fullName.trim(),
        if (phone != null && phone.trim().isNotEmpty) 'phone': phone.trim(),
      },
      parseData: _parseSession,
    );
    final session = envelope.data!;
    _assertCustomer(session.user);
    await tokenStorage.saveTokens(
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    );
    return session;
  }

  Future<AuthSession> login({
    required String email,
    required String password,
  }) async {
    final envelope = await client.postEnvelope<AuthSession>(
      '/auth/login',
      data: {
        'email': email.trim(),
        'password': password,
      },
      parseData: _parseSession,
    );
    final session = envelope.data!;
    _assertCustomer(session.user);
    await tokenStorage.saveTokens(
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    );
    return session;
  }

  Future<AuthSession?> restoreSession() async {
    final refresh = await tokenStorage.readRefreshToken();
    final access = await tokenStorage.readAccessToken();
    if ((refresh == null || refresh.isEmpty) &&
        (access == null || access.isEmpty)) {
      return null;
    }

    if (refresh != null && refresh.isNotEmpty) {
      try {
        return await refreshSession(refresh);
      } on ApiException catch (e) {
        if (_isInvalidAuth(e)) {
          await tokenStorage.clear();
          return null;
        }
        // Network / transient — keep tokens and try access token below.
      } catch (_) {
        // Keep tokens; try access token below.
      }
    }

    if (access != null && access.isNotEmpty) {
      try {
        final user = await me();
        return AuthSession(
          user: user,
          accessToken: access,
          refreshToken: refresh ?? '',
        );
      } on ApiException catch (e) {
        if (_isInvalidAuth(e)) {
          await tokenStorage.clear();
          return null;
        }
        // Offline / API down: keep tokens so next launch can restore.
        return null;
      } catch (_) {
        return null;
      }
    }

    return null;
  }

  Future<AuthSession> refreshSession([String? rawRefresh]) async {
    final refresh = rawRefresh ?? await tokenStorage.readRefreshToken();
    if (refresh == null || refresh.isEmpty) {
      throw const ApiException(
        code: 'NO_REFRESH',
        message: 'No refresh token',
      );
    }
    final envelope = await client.postEnvelope<AuthSession>(
      '/auth/refresh',
      data: {'refreshToken': refresh},
      parseData: _parseSession,
    );
    final session = envelope.data!;
    _assertCustomer(session.user);
    await tokenStorage.saveTokens(
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    );
    return session;
  }

  Future<bool> tryRefresh() async {
    try {
      await refreshSession();
      return true;
    } on ApiException catch (e) {
      if (_isInvalidAuth(e)) {
        await tokenStorage.clear();
      }
      // Network errors keep tokens so the session survives until logout.
      return false;
    } catch (_) {
      return false;
    }
  }

  Future<AuthUser> me() async {
    final envelope = await client.getEnvelope<AuthUser>(
      '/auth/me',
      parseData: (raw) {
        if (raw is! Map) throw const FormatException('me payload invalid');
        return AuthUser.fromJson(Map<String, dynamic>.from(raw));
      },
    );
    final user = envelope.data!;
    _assertCustomer(user);
    return user;
  }

  Future<void> logout() async {
    final refresh = await tokenStorage.readRefreshToken();
    try {
      if (refresh != null && refresh.isNotEmpty) {
        await client.postEnvelope<Object?>(
          '/auth/logout',
          data: {'refreshToken': refresh},
          parseData: (_) => null,
        );
      }
    } catch (_) {
      // still clear local session
    } finally {
      await tokenStorage.clear();
    }
  }

  AuthSession _parseSession(Object? raw) {
    if (raw is! Map) throw const FormatException('auth payload invalid');
    return AuthSession.fromJson(Map<String, dynamic>.from(raw));
  }

  void _assertCustomer(AuthUser user) {
    if (!user.isCustomer) {
      throw ApiException(
        code: 'ROLE_FORBIDDEN',
        message: 'This app is for customers only (got ${user.role})',
      );
    }
  }

  /// Clear storage only for real auth rejection — not for NETWORK / connection refused.
  bool _isInvalidAuth(ApiException e) {
    if (e.statusCode == 401 || e.statusCode == 403) return true;
    final code = e.code.toUpperCase();
    // Nest AuthErrorCode values + common aliases
    const codes = {
      'NO_REFRESH',
      'AUTH_006', // INVALID_REFRESH
      'AUTH_007', // REFRESH_REUSE
      'AUTH_008', // TOKEN_EXPIRED
      'AUTH_009', // TOKEN_INVALID
      'AUTH_010', // FORBIDDEN_ROLE
      'INVALID_TOKEN',
      'TOKEN_INVALID',
      'INVALID_REFRESH',
      'REFRESH_INVALID',
      'REFRESH_REUSE',
      'UNAUTHORIZED',
      'FORBIDDEN',
      'ROLE_FORBIDDEN',
      'AUTH_INVALID',
    };
    return codes.contains(code);
  }
}
