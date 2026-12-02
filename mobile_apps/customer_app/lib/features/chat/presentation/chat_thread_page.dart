import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_radii.dart';
import '../../../core/theme/app_shadows.dart';
import '../../../core/theme/app_spacing.dart';
import '../../../core/widgets/app_button.dart';
import '../data/chat_models.dart';
import 'bloc/chat_thread_bloc.dart';

class ChatThreadPage extends StatefulWidget {
  const ChatThreadPage({super.key, this.title});

  /// Optional display name (e.g. driver) for the app bar.
  final String? title;

  @override
  State<ChatThreadPage> createState() => _ChatThreadPageState();
}

class _ChatThreadPageState extends State<ChatThreadPage> {
  final _input = TextEditingController();
  final _scroll = ScrollController();

  @override
  void initState() {
    super.initState();
    _scroll.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scroll.removeListener(_onScroll);
    _scroll.dispose();
    _input.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (!_scroll.hasClients) return;
    // List is reversed: maxScrollExtent is older messages.
    if (_scroll.position.pixels >= _scroll.position.maxScrollExtent - 80) {
      context.read<ChatThreadBloc>().add(const ChatThreadLoadMore());
    }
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
            Text(widget.title ?? 'Chat with driver'),
            Text(
              'Trip messages',
              style: textTheme.bodySmall?.copyWith(color: AppColors.muted),
            ),
          ],
        ),
      ),
      body: BlocConsumer<ChatThreadBloc, ChatThreadState>(
        listener: (context, state) {
          if (state.message != null) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text(state.message!)),
            );
          }
        },
        builder: (context, state) {
          if (state.status == ChatThreadStatus.loading ||
              state.status == ChatThreadStatus.initial) {
            return const Center(child: CircularProgressIndicator());
          }
          if (state.status == ChatThreadStatus.failure &&
              state.thread == null) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.lg),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      state.message ?? 'Failed to open chat',
                      textAlign: TextAlign.center,
                      style: textTheme.bodyMedium?.copyWith(
                        color: AppColors.muted,
                      ),
                    ),
                    const SizedBox(height: AppSpacing.md),
                    SizedBox(
                      width: 160,
                      child: AppButton(
                        label: 'Retry',
                        expanded: false,
                        onPressed: () => context
                            .read<ChatThreadBloc>()
                            .add(const ChatThreadStarted()),
                      ),
                    ),
                  ],
                ),
              ),
            );
          }

          final myId = context.read<ChatThreadBloc>().myUserId;
          final chronological = state.messages.reversed.toList();

          return Column(
            children: [
              if (state.readOnly)
                Container(
                  width: double.infinity,
                  color: AppColors.amberSoft,
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.md,
                    vertical: AppSpacing.sm,
                  ),
                  child: Text(
                    'Chat is read-only — this trip is completed or cancelled.',
                    textAlign: TextAlign.center,
                    style: textTheme.bodySmall?.copyWith(
                      color: AppColors.amber,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              Expanded(
                child: chronological.isEmpty
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(AppSpacing.xl),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                Icons.forum_outlined,
                                size: 44,
                                color: AppColors.muted.withValues(alpha: 0.45),
                              ),
                              const SizedBox(height: AppSpacing.sm),
                              Text(
                                'Say hello to your driver',
                                style: textTheme.titleSmall?.copyWith(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              const SizedBox(height: AppSpacing.xxs),
                              Text(
                                'Use a quick reply or type a message below.',
                                textAlign: TextAlign.center,
                                style: textTheme.bodySmall?.copyWith(
                                  color: AppColors.muted,
                                ),
                              ),
                            ],
                          ),
                        ),
                      )
                    : ListView.builder(
                        controller: _scroll,
                        reverse: true,
                        padding: const EdgeInsets.fromLTRB(
                          AppSpacing.md,
                          AppSpacing.md,
                          AppSpacing.md,
                          AppSpacing.sm,
                        ),
                        itemCount: chronological.length +
                            (state.loadingMore ? 1 : 0),
                        itemBuilder: (context, index) {
                          if (state.loadingMore &&
                              index == chronological.length) {
                            return const Padding(
                              padding: EdgeInsets.all(AppSpacing.sm),
                              child: Center(
                                child: SizedBox(
                                  width: 20,
                                  height: 20,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                  ),
                                ),
                              ),
                            );
                          }
                          // reverse:true → index 0 is newest
                          final msg = chronological[
                              chronological.length - 1 - index];
                          final mine = msg.senderId == myId;
                          return _Bubble(message: msg, mine: mine);
                        },
                      ),
              ),
              if (!state.readOnly) _Composer(
                input: _input,
                sending: state.sending,
                onSend: () => _send(context),
                onPreset: (p) => context
                    .read<ChatThreadBloc>()
                    .add(ChatThreadSendPreset(p)),
              ),
            ],
          );
        },
      ),
    );
  }

  void _send(BuildContext context) {
    final text = _input.text;
    if (text.trim().isEmpty) return;
    context.read<ChatThreadBloc>().add(ChatThreadSendText(text));
    _input.clear();
  }
}

class _Composer extends StatelessWidget {
  const _Composer({
    required this.input,
    required this.sending,
    required this.onSend,
    required this.onPreset,
  });

  final TextEditingController input;
  final bool sending;
  final VoidCallback onSend;
  final ValueChanged<String> onPreset;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    return Container(
      decoration: BoxDecoration(
        color: AppColors.white,
        border: const Border(top: BorderSide(color: AppColors.line)),
        boxShadow: AppShadows.card,
      ),
      child: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            SizedBox(
              height: 48,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.fromLTRB(
                  AppSpacing.md,
                  AppSpacing.sm,
                  AppSpacing.md,
                  AppSpacing.xs,
                ),
                children: [
                  for (final p in kChatPresets)
                    Padding(
                      padding: const EdgeInsets.only(right: AppSpacing.xs),
                      child: ActionChip(
                        label: Text(p),
                        labelStyle: textTheme.labelMedium?.copyWith(
                          color: AppColors.orangeDeep,
                          fontWeight: FontWeight.w600,
                        ),
                        backgroundColor: AppColors.orangeSoft,
                        side: BorderSide.none,
                        shape: RoundedRectangleBorder(
                          borderRadius: AppRadii.pillAll,
                        ),
                        onPressed: sending ? null : () => onPreset(p),
                      ),
                    ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.md,
                0,
                AppSpacing.md,
                AppSpacing.md,
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Expanded(
                    child: TextField(
                      controller: input,
                      minLines: 1,
                      maxLines: 4,
                      textInputAction: TextInputAction.send,
                      style: textTheme.bodyMedium,
                      decoration: InputDecoration(
                        hintText: 'Message…',
                        hintStyle: textTheme.bodyMedium?.copyWith(
                          color: AppColors.muted,
                        ),
                        filled: true,
                        fillColor: AppColors.canvas,
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: AppSpacing.md,
                          vertical: AppSpacing.sm,
                        ),
                        border: OutlineInputBorder(
                          borderRadius: AppRadii.lgAll,
                          borderSide: const BorderSide(color: AppColors.line),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: AppRadii.lgAll,
                          borderSide: const BorderSide(color: AppColors.line),
                        ),
                        focusedBorder: OutlineInputBorder(
                          borderRadius: AppRadii.lgAll,
                          borderSide: const BorderSide(
                            color: AppColors.orange,
                            width: 1.5,
                          ),
                        ),
                        isDense: true,
                      ),
                      onSubmitted: (_) => onSend(),
                    ),
                  ),
                  const SizedBox(width: AppSpacing.xs),
                  Material(
                    color: sending ? AppColors.line : AppColors.orange,
                    shape: const CircleBorder(),
                    child: InkWell(
                      customBorder: const CircleBorder(),
                      onTap: sending ? null : onSend,
                      child: SizedBox(
                        width: 48,
                        height: 48,
                        child: Center(
                          child: sending
                              ? const SizedBox(
                                  width: 18,
                                  height: 18,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2.2,
                                    color: AppColors.orange,
                                  ),
                                )
                              : const Icon(
                                  Icons.send_rounded,
                                  color: AppColors.white,
                                  size: 22,
                                ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Bubble extends StatelessWidget {
  const _Bubble({required this.message, required this.mine});

  final ChatMessage message;
  final bool mine;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final bg = mine ? AppColors.orange : AppColors.white;
    final fg = mine ? AppColors.white : AppColors.ink;
    final label = message.body?.isNotEmpty == true
        ? message.body!
        : (message.type == 'IMAGE'
            ? '[Image]'
            : message.type == 'VOICE'
                ? '[Voice]'
                : '[Message]');

    return Align(
      alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: AppSpacing.xxs),
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.sm,
          vertical: AppSpacing.xs,
        ),
        constraints: BoxConstraints(
          maxWidth: MediaQuery.sizeOf(context).width * 0.78,
        ),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.only(
            topLeft: const Radius.circular(AppRadii.md),
            topRight: const Radius.circular(AppRadii.md),
            bottomLeft: Radius.circular(mine ? AppRadii.md : 4),
            bottomRight: Radius.circular(mine ? 4 : AppRadii.md),
          ),
          border: mine ? null : Border.all(color: AppColors.line),
          boxShadow: mine ? null : AppShadows.card,
        ),
        child: Column(
          crossAxisAlignment:
              mine ? CrossAxisAlignment.end : CrossAxisAlignment.start,
          children: [
            if (!mine && message.senderName != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 2),
                child: Text(
                  message.senderName!,
                  style: textTheme.labelSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: AppColors.muted,
                  ),
                ),
              ),
            Text(
              label,
              style: textTheme.bodyMedium?.copyWith(
                color: fg,
                height: 1.35,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              _time(message.createdAt),
              style: textTheme.labelSmall?.copyWith(
                fontSize: 10,
                color: fg.withValues(alpha: mine ? 0.75 : 0.55),
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _time(DateTime t) {
    final local = t.toLocal();
    final h = local.hour.toString().padLeft(2, '0');
    final m = local.minute.toString().padLeft(2, '0');
    return '$h:$m';
  }
}
