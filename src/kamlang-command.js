import { ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, MessageFlags } from 'discord.js';
import { runKamlang, MAX_CODE, MAX_INPUT } from './kamlang-runner.js';

const MODAL_ID = 'kamlang:run:v1';
const running = new Set();
const cooldown = new Map();
const MAX_CONCURRENT = 2;
const COOLDOWN_MS = 5000;
const noMentions = { parse: [], repliedUser: false };

function makeModal() {
  return new ModalBuilder().setCustomId(MODAL_ID).setTitle('캄어 코드 실행').addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('code').setLabel('캄어 코드')
        .setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(MAX_CODE)
        .setPlaceholder('쮸글사용료("안녕!")'),
    ),
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('stdin').setLabel('표준 입력 (선택)')
        .setStyle(TextInputStyle.Paragraph).setRequired(false).setMaxLength(MAX_INPUT),
    ),
  );
}

export function formatKamResult(result) {
  const labels = {
    success: '실행 성공', error: '실행 오류', timeout: '실행 시간 초과',
    'output-limit': '출력 한도 초과', 'resource-limit': '실행 자원 한도 초과',
    crash: '인터프리터 비정상 종료', unavailable: '캄어 실행 환경을 사용할 수 없습니다.',
  };
  const summary = '**캄어 · ' + (labels[result.status] || '실행 오류') + '**'
    + ' (' + result.elapsed + 'ms)';
  if (result.status === 'unavailable') return { content: summary, allowedMentions: noMentions };
  const output = [
    result.stdout ? '출력:\n' + result.stdout : '',
    result.stderr ? '오류:\n' + result.stderr : '',
  ].filter(Boolean).join('\n') || '(출력 없음)';
  if (output.length > 1750 || output.includes('\x60\x60\x60')) {
    return { content: summary + '\n결과는 첨부 파일을 확인해 주세요.',
      files: [{ attachment: Buffer.from(output, 'utf8'), name: 'kamlang-result.txt' }], allowedMentions: noMentions };
  }
  return { content: summary + '\n\x60\x60\x60text\n' + output + '\n\x60\x60\x60', allowedMentions: noMentions };
}

export async function handleKamlangInteraction(interaction) {
  if (interaction.isChatInputCommand() && interaction.commandName === '캄어') {
    await interaction.showModal(makeModal());
    return true;
  }
  if (!interaction.isModalSubmit() || interaction.customId !== MODAL_ID) return false;
  const user = interaction.user.id;
  const now = Date.now();
  for (const [id, expires] of cooldown) if (expires <= now) cooldown.delete(id);
  if (running.has(user) || cooldown.has(user) || running.size >= MAX_CONCURRENT) {
    await interaction.reply({ content: '실행 중이거나 대기 시간이 남아 있습니다. 잠시 후 다시 시도해 주세요.',
      flags: MessageFlags.Ephemeral, allowedMentions: noMentions });
    return true;
  }
  running.add(user);
  cooldown.set(user, now + COOLDOWN_MS);
  try {
    await interaction.deferReply();
    const code = interaction.fields.getTextInputValue('code');
    const input = interaction.fields.getTextInputValue('stdin');
    const result = await runKamlang(code, input);
    await interaction.editReply(formatKamResult(result));
  } catch {
    if (interaction.deferred) {
      await interaction.editReply({ content: '캄어 실행 요청을 처리하지 못했습니다. 코드와 입력값을 확인해 주세요.',
        allowedMentions: noMentions });
    }
  } finally {
    running.delete(user);
  }
  return true;
}
