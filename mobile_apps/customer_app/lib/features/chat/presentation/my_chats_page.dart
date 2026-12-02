import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../core/realtime/realtime_client.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_spacing.dart';
import '../../../core/widgets/app_badge.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_card.dart';
import '../../auth/presentation/bloc/auth_bloc.dart';
import '../data/chat_models.dart';
import '../data/chat_repository.dart';
import 'bloc/chat_thread_bloc.dart';
import 'chat_thread_page.dart';

class MyChatsPage extends StatefulWidget {
  const MyChatsPage({super.key, this.embedded = false});

  final bool embedded;

  @override
  State<MyChatsPage> createState() => _MyChatsPageState();
}

class _MyChatsPageState extends State<MyChatsPage> {
  late Future<List<ChatThread>> _future;

  @override
  void initState() {
    super.initState();
    _future = context.read<ChatRepository>().listMine();
  }

  Future<void> _reload() async {
    setState(() {
      _future = context.read<ChatRepository>().listMine();
    });
    await _future;
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(widget.embedded ? 'Chat' : 'Chats'),
            Text(
              'Message your assigned driver',
              style: textTheme.bodySmall?.copyWith(color: AppColors.muted),
            ),
          ],
        ),
        automaticallyImplyLeading: !widget.embedded,
      ),
      body: SafeArea(
        child: RefreshIndicator(
          color: AppColors.orange,
          onRefresh: _reload,
          child: FutureBuilder<List<ChatThread>>(
            future: _future,
            builder: (context, snap) {
              if (snap.connectionState != ConnectionState.done) {
                return const Center(child: CircularProgressIndicator());
              }
              if (snap.hasError) {
                return ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.all(AppSpacing.lg),
                  children: [
                    const SizedBox(height: 80),
                    Center(
                      child: Text(
                        '${snap.error}',
                        textAlign: TextAlign.center,
                        style: textTheme.bodyMedium?.copyWith(
                          color: AppColors.muted,
                        ),
                      ),
                    ),
                    const SizedBox(height: AppSpacing.md),
                    Center(
                      child: SizedBox(
                        width: 160,
                        child: AppButton(
                          label: 'Retry',
                          expanded: false,
                          onPressed: _reload,
                        ),
                      ),
                    ),
                  ],
                );
              }
              final items = snap.data ?? const [];
              if (items.isEmpty) {
                return ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.all(AppSpacing.lg),
                  children: [
                    const SizedBox(height: 100),
                    Icon(
                      Icons.chat_bubble_outline_rounded,
                      size: 48,
                      color: AppColors.muted.withValues(alpha: 0.5),
                    ),
                    const SizedBox(height: AppSpacing.md),
                    Text(
                      'No chats yet',
                      textAlign: TextAlign.center,
                      style: textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: AppSpacing.xs),
                    Text(
                      'Open chat from an assigned trip to talk with your driver.',
                      textAlign: TextAlign.center,
                      style: textTheme.bodyMedium?.copyWith(
                        color: AppColors.muted,
                      ),
                    ),
                  ],
                );
              }
              return ListView.separated(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(
                  AppSpacing.md,
                  AppSpacing.xs,
                  AppSpacing.md,
                  AppSpacing.xl,
                ),
                itemCount: items.length,
                separatorBuilder: (_, _) =>
                    const SizedBox(height: AppSpacing.sm),
                itemBuilder: (context, index) {
                  final t = items[index];
                  final me = context.read<AuthBloc>().state.user?.id;
                  final other = t.participants
                      .where((p) => p.id != me)
                      .map((p) => p.fullName)
                      .join(', ');
                  final title = other.isEmpty ? 'Driver chat' : other;
                  final preview = t.lastMessage?.body ??
                      (t.readOnly ? 'Read-only thread' : 'No messages yet');

                  return AppCard(
                    padding: const EdgeInsets.all(AppSpacing.md),
                    onTap: () async {
                      if (me == null) return;
                      await Navigator.of(context).push(
                        MaterialPageRoute<void>(
                          builder: (_) => BlocProvider(
                            create: (ctx) => ChatThreadBloc(
                              repository: context.read<ChatRepository>(),
                              realtime: context.read<RealtimeClient>(),
                              myUserId: me,
                              threadId: t.id,
                              tripId: t.tripId,
                            )..add(const ChatThreadStarted()),
                            child: ChatThreadPage(title: title),
                          ),
                        ),
                      );
                      await _reload();
                    },
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 24,
                          backgroundColor: AppColors.orangeSoft,
                          child: Text(
                            _initials(title),
                            style: textTheme.titleSmall?.copyWith(
                              color: AppColors.orangeDeep,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                        const SizedBox(width: AppSpacing.sm),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      title,
                                      style: textTheme.titleSmall?.copyWith(
                                        fontWeight: FontWeight.w700,
                                      ),
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                  ),
                                  if (t.readOnly)
                                    const AppBadge(
                                      label: 'Read-only',
                                      tone: AppBadgeTone.muted,
                                    )
                                  else if (t.tripStatus != null &&
                                      t.tripStatus!.isNotEmpty)
                                    AppBadge(
                                      label: _statusLabel(t.tripStatus!),
                                      tone: AppBadgeTone.blue,
                                    ),
                                ],
                              ),
                              const SizedBox(height: AppSpacing.xxs),
                              Text(
                                preview,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: textTheme.bodySmall?.copyWith(
                                  color: AppColors.muted,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: AppSpacing.xs),
                        const Icon(
                          Icons.chevron_right_rounded,
                          color: AppColors.muted,
                        ),
                      ],
                    ),
                  );
                },
              );
            },
          ),
        ),
      ),
    );
  }

  String _initials(String name) {
    final parts = name.trim().split(RegExp(r'\s+'));
    if (parts.isEmpty || parts.first.isEmpty) return 'D';
    if (parts.length == 1) return parts.first[0].toUpperCase();
    return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
  }

  String _statusLabel(String status) {
    return switch (status) {
      'ASSIGNED' => 'Assigned',
      'EN_ROUTE_PICKUP' => 'En route',
      'AT_PICKUP' => 'At pickup',
      'IN_TRANSIT' => 'In transit',
      'DELIVERED' => 'Delivered',
      'COMPLETED' => 'Done',
      'CANCELLED' => 'Cancelled',
      _ => status.replaceAll('_', ' ').toLowerCase(),
    };
  }
}
