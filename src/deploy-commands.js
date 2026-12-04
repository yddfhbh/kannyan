import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PermissionsBitField, REST, Routes, SlashCommandBuilder } from 'discord.js';

const { DISCORD_TOKEN, CLIENT_ID } = process.env;
const guildId = process.env.GUILD_ID?.trim();
const dailyPuzzleAnnouncementGuildId = '1219197226572840990';

const quickPlayRecordChoices = [
  { name: 'top', value: 'top' },
  { name: 'recent', value: 'recent' },
];
const tetrioRecordHistoryDisplayChoices = [
  { name: '전부', value: 'all' },
];
const adminOnlyPermission = PermissionsBitField.Flags.Administrator;

function buildSlashCommands() {
  return [
  new SlashCommandBuilder()
    .setName('캄어')
    .setDescription('캄어 코드를 실행합니다.')
    .setIntegrationTypes(0, 1)
    .setContexts(0, 1, 2)
    .toJSON(),
  new SlashCommandBuilder()
    .setName('리오로그인')
    .setDescription('지정 운영자가 Discord 유저의 TETR.IO 계정을 수동 연동합니다.')
    .setDefaultMemberPermissions(0)
    .addUserOption((option) => option.setName('유저').setDescription('연동할 Discord 유저').setRequired(true))
    .addStringOption((option) => option.setName('닉네임').setDescription('TETR.IO 닉네임').setRequired(true))
    .toJSON(),
  new SlashCommandBuilder()
    .setName('리오로그인수정')
    .setDescription('지정 운영자가 Discord 유저의 TETR.IO 계정 연동을 수정합니다.')
    .setDefaultMemberPermissions(0)
    .addUserOption((option) => option.setName('유저').setDescription('수정할 Discord 유저').setRequired(true))
    .addStringOption((option) => option.setName('닉네임').setDescription('새 TETR.IO 닉네임').setRequired(true))
    .toJSON(),
  new SlashCommandBuilder()
    .setName('리오로그인삭제')
    .setDescription('지정 운영자가 Discord 유저의 TETR.IO 수동 연동을 삭제합니다.')
    .setDefaultMemberPermissions(0)
    .addUserOption((option) => option.setName('유저').setDescription('연동을 삭제할 Discord 유저').setRequired(true))
    .toJSON(),
  new SlashCommandBuilder()
    .setName('체슬')
    .setDescription('Chessle 체스 오프닝 추측 게임을 실행합니다.')
    .toJSON(),
  new SlashCommandBuilder()
    .setName('도움말')
    .setDescription('사용 가능한 명령어를 보여줍니다.')
    .toJSON(),
  new SlashCommandBuilder()
    .setName('말걸기')
    .setDescription('깐냥이에게 말을 겁니다.')
    .addStringOption((option) =>
      option
        .setName('질문')
        .setDescription('깐냥이에게 할 질문')
        .setRequired(true)
        .setMaxLength(300)
    )
    .addAttachmentOption((option) =>
      option
        .setName('이미지')
        .setDescription('대화에 함께 보낼 이미지')
        .setRequired(false)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('가르치기')
    .setDescription('만료되지 않는 영구 기억에 정보를 저장합니다.')
    .addStringOption((option) =>
      option
        .setName('정보')
        .setDescription('봇이 영구적으로 기억할 정보')
        .setRequired(true)
        .setMaxLength(1800)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('블랙리스트')
    .setDescription('특정 디스코드 계정을 봇 사용 금지 목록에 추가하거나 제거합니다.')
    .addSubcommand((subcommand) =>
      subcommand
        .setName('추가')
        .setDescription('디스코드 계정을 블랙리스트에 추가합니다.')
        .addStringOption((option) =>
          option
            .setName('유저아이디')
            .setDescription('차단할 디스코드 계정 ID')
            .setRequired(true)
        )
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('제거')
        .setDescription('디스코드 계정을 블랙리스트에서 제거합니다.')
        .addStringOption((option) =>
          option
            .setName('유저아이디')
            .setDescription('차단 해제할 디스코드 계정 ID')
            .setRequired(true)
        )
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('목록')
        .setDescription('현재 블랙리스트에 등록된 계정 목록을 봅니다.')
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('삭제')
    .setDescription('조건에 맞는 메시지를 서버 전체에서 삭제합니다.')
    .addStringOption((option) =>
      option
        .setName('단어')
        .setDescription('이 단어가 포함된 메시지를 삭제합니다.')
        .setRequired(false)
        .setMaxLength(100)
    )
    .addUserOption((option) =>
      option
        .setName('유저')
        .setDescription('이 유저가 보낸 메시지를 삭제합니다.')
        .setRequired(false)
    )
    .toJSON(),
  new SlashCommandBuilder()
  .setName('일일퍼즐지정')
  .setDescription('이 채널을 매일 일일 체스 퍼즐 알림 채널로 지정합니다.')
  .toJSON(),
  new SlashCommandBuilder()
  .setName('일일퍼즐해제')
  .setDescription('이 서버의 일일 체스 퍼즐 알림 채널 지정을 해제합니다.')
  .toJSON(),
  new SlashCommandBuilder()
    .setName('일일퍼즐기록초기화')
    .setDescription('오늘 일일퍼즐 기록을 지워 다시 풀 수 있게 합니다.')
    .setDefaultMemberPermissions(adminOnlyPermission)
    .addUserOption((option) =>
      option
        .setName('유저')
        .setDescription('비우면 오늘 기록 전체, 지정하면 해당 유저만 초기화합니다.')
        .setRequired(false)
    )
    .toJSON(),

new SlashCommandBuilder()
  .setName('일일퍼즐')
  .setDescription('오늘의 일일 체스 퍼즐을 DM으로 받습니다.')
  .toJSON(),
new SlashCommandBuilder()
  .setName('퍼즐러쉬')
  .setDescription('DM으로 이어서 푸는 퍼즐러쉬를 시작합니다.')
  .toJSON(),
new SlashCommandBuilder()
  .setName('퍼즐리더보드')
  .setDescription('일일퍼즐 참가자 퍼즐 레이팅 상위 10명을 보여줍니다.')
  .toJSON(),
new SlashCommandBuilder()
  .setName('퍼즐레이팅')
  .setDescription('퍼즐 레이팅 카드와 현재 등수를 보여줍니다.')
  .addUserOption((option) =>
    option
      .setName('유저')
      .setDescription('확인할 디스코드 유저, 생략하면 본인')
      .setRequired(false)
  )
  .toJSON(),
  new SlashCommandBuilder()
    .setName('체닷')
    .setDescription('Chess.com 레이팅을 조회합니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('Chess.com 닉네임 또는 프로필 주소')
        .setRequired(true)
    )
    .toJSON(),
  ...['의심유저', '의심유저중지'].map((name) =>
    new SlashCommandBuilder()
      .setName(name)
      .setDescription(name === '의심유저' ? '체스 계정의 공개 상태를 주기적으로 감시합니다.' : '현재 채널의 체스 계정 감시를 종료합니다.')
      .addStringOption((option) => option.setName('닉네임').setDescription('플랫폼의 계정 닉네임').setRequired(true).setMaxLength(32))
      .addStringOption((option) => option.setName('플랫폼').setDescription('체스 플랫폼').setRequired(true)
        .addChoices({ name: '체닷', value: 'chesscom' }, { name: '리체스', value: 'lichess' }))
      .toJSON()
  ),
  new SlashCommandBuilder()
    .setName('의심유저목록')
    .setDescription('현재 채널의 체스 계정 감시 목록을 확인합니다.')
    .toJSON(),
  new SlashCommandBuilder()
    .setName('리체스')
    .setDescription('Lichess 레이팅을 조회합니다.')
    .addStringOption((option) =>
      option
        .setName('멤버이름')
        .setDescription('Lichess 멤버 이름 또는 프로필 주소')
        .setRequired(true)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('테토')
    .setDescription('TETR.IO 프로필 카드를 이미지로 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 또는 프로필 주소, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('업적')
    .setDescription('TETR.IO 업적 카드를 이미지로 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('업적')
        .setDescription('보여줄 업적 이름')
        .setRequired(true)
        .setAutocomplete(true)
    )
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 또는 프로필 주소, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('스탯')
    .setDescription('TETR.IO 스탯 카드 또는 최근 전적 평균 스탯 카드를 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 또는 프로필 주소, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .addIntegerOption((option) =>
      option
        .setName('숫자')
        .setDescription('최근 전적 개수 (1~20)')
        .setMinValue(1)
        .setMaxValue(20)
        .setRequired(false)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('ts')
    .setDescription('TETR.IO 스탯 카드 또는 최근 전적 평균 스탯 카드를 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 또는 프로필 주소, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .addIntegerOption((option) =>
      option
        .setName('숫자')
        .setDescription('최근 전적 개수 (1~20)')
        .setMinValue(1)
        .setMaxValue(20)
        .setRequired(false)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('그래프')
    .setDescription('TETR.IO Opener/Plonk/Stride/Inf DS 그래프를 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 여러 개 또는 APM PPS VS 숫자 3개, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('스타일')
    .setDescription('TETR.IO 공격/속도/수비/치즈 스타일 그래프를 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 여러 개 또는 APM PPS VS 숫자 3개, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('비교')
    .setDescription('TETR.IO 주요 스탯 비교 그래프를 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 여러 개 또는 APM PPS VS 숫자 3개, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('분석')
    .setDescription('첨부한 TETR.IO 리플레이 파일을 MinoMuncher 그래프로 분석합니다.')
    .addAttachmentOption((option) =>
      option
        .setName('파일')
        .setDescription('선택사항: TETR.IO .ttrm 리플레이 파일')
        .setRequired(false)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('랭크컷')
    .setDescription('TETRA LEAGUE 랭크컷 이미지를 보여줍니다.')
    .toJSON(),
  new SlashCommandBuilder()
    .setName('전적')
    .setDescription('TETR.IO TETRA LEAGUE 최근 경기 전적을 이미지로 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 또는 프로필 주소, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .addIntegerOption((option) =>
      option
        .setName('숫자')
        .setDescription('가져올 경기 순번, 기본값은 1')
        .setRequired(false)
        .setMinValue(1)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('체스비교')
    .setDescription('두 사람의 체스 레이팅과 예상 승률을 비교합니다.')
    .addStringOption((option) =>
      option
        .setName('플랫폼')
        .setDescription('비교할 플랫폼')
        .setRequired(true)
        .addChoices(
          { name: '체닷', value: 'chesscom' },
          { name: '리체스', value: 'lichess' }
        )
    )
    .addStringOption((option) =>
      option
        .setName('타임컨트롤')
        .setDescription('비교할 타임컨트롤')
        .setRequired(true)
        .addChoices(
          { name: '래피드', value: 'rapid' },
          { name: '블리츠', value: 'blitz' },
          { name: '불릿', value: 'bullet' }
        )
    )
    .addStringOption((option) =>
      option
        .setName('닉네임1')
        .setDescription('첫 번째 닉네임 또는 프로필 주소')
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName('닉네임2')
        .setDescription('두 번째 닉네임 또는 프로필 주소')
        .setRequired(true)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('승률예측')
    .setDescription('점수 두 개로 Elo 기반 예상 승률을 계산합니다.')
    .addIntegerOption((option) =>
      option
        .setName('점수1')
        .setDescription('첫 번째 점수')
        .setRequired(true)
        .setMinValue(1)
    )
    .addIntegerOption((option) =>
      option
        .setName('점수2')
        .setDescription('두 번째 점수')
        .setRequired(true)
        .setMinValue(1)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('알람')
    .setDescription('몇 분 뒤에 알람 내용을 멘션으로 알려줍니다.')
    .addStringOption((option) =>
      option
        .setName('내용')
        .setDescription('알람으로 받을 내용')
        .setRequired(true)
        .setMaxLength(500)
    )
    .addIntegerOption((option) =>
      option
        .setName('분')
        .setDescription('몇 분 뒤에 알람을 받을지, 1분부터 10080분까지')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(10080)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('라이브레이팅')
    .setDescription('World Chess 라이브레이팅 순위를 조회합니다.')
    .addStringOption((option) =>
      option
        .setName('종류')
        .setDescription('조회할 레이팅 종류')
        .setRequired(true)
        .addChoices(
          { name: '클래시컬', value: 'classical' },
          { name: '블리츠', value: 'blitz' },
          { name: '래피드', value: 'rapid' }
        )
    )
    .addIntegerOption((option) =>
      option
        .setName('사람수')
        .setDescription('출력할 사람 수, 1명부터 50명까지')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(50)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('브아카')
    .setDescription('내 디스코드 계정에 V-ARCHIVE 닉네임을 저장합니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('V-ARCHIVE 닉네임')
        .setRequired(true)
        .setMaxLength(40)
    )
    .toJSON(),
  new SlashCommandBuilder()
  .setName('b30')
  .setDescription('V-ARCHIVE 티어 카드를 이미지로 보여줍니다.')
  .addIntegerOption((option) =>
    option
      .setName('버튼')
      .setDescription('조회할 버튼 수')
      .setRequired(true)
      .addChoices(
        { name: '4버튼', value: 4 },
        { name: '5버튼', value: 5 },
        { name: '6버튼', value: 6 },
        { name: '8버튼', value: 8 }
      )
  )
  .addStringOption((option) =>
    option
      .setName('닉네임')
      .setDescription('V-ARCHIVE 닉네임')
      .setRequired(false)
      .setMaxLength(40)
  )
  .addStringOption((option) =>
    option
      .setName('테마')
      .setDescription('카드 테마, 생략하면 기본 밝은 테마')
      .setRequired(false)
      .addChoices(
        { name: '기본', value: 'light' },
        { name: '다크', value: 'dark' }
      )
  )
  .toJSON(),
  new SlashCommandBuilder()
  .setName('b10')
  .setDescription('V-ARCHIVE 상위 10곡 티어 카드를 5x2 배치로 보여줍니다.')
  .addIntegerOption((option) =>
    option
      .setName('버튼')
      .setDescription('조회할 버튼 수')
      .setRequired(true)
      .addChoices(
        { name: '4버튼', value: 4 },
        { name: '5버튼', value: 5 },
        { name: '6버튼', value: 6 },
        { name: '8버튼', value: 8 }
      )
  )
  .addStringOption((option) =>
    option
      .setName('닉네임')
      .setDescription('V-ARCHIVE 닉네임')
      .setRequired(false)
      .setMaxLength(40)
  )
  .addStringOption((option) =>
    option
      .setName('테마')
      .setDescription('카드 테마, 생략하면 기본 밝은 테마')
      .setRequired(false)
      .addChoices(
        { name: '기본', value: 'light' },
        { name: '다크', value: 'dark' }
      )
  )
  .toJSON(),
  new SlashCommandBuilder()
  .setName('b50')
  .setDescription('V-ARCHIVE 상위 50곡 티어 카드를 10x5 배치로 보여줍니다.')
  .addIntegerOption((option) =>
    option
      .setName('버튼')
      .setDescription('조회할 버튼 수')
      .setRequired(true)
      .addChoices(
        { name: '4버튼', value: 4 },
        { name: '5버튼', value: 5 },
        { name: '6버튼', value: 6 },
        { name: '8버튼', value: 8 }
      )
  )
  .addStringOption((option) =>
    option
      .setName('닉네임')
      .setDescription('V-ARCHIVE 닉네임')
      .setRequired(false)
      .setMaxLength(40)
  )
  .addStringOption((option) =>
    option
      .setName('테마')
      .setDescription('카드 테마, 생략하면 기본 밝은 테마')
      .setRequired(false)
      .addChoices(
        { name: '기본', value: 'light' },
        { name: '다크', value: 'dark' }
      )
  )
  .toJSON(),
  new SlashCommandBuilder()
    .setName('서열표')
    .setDescription('V-ARCHIVE 곡의 4B/5B/6B/8B 난이도를 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('곡명')
        .setDescription('검색할 곡 이름')
        .setRequired(false)
        .setMaxLength(200)
    )
    .addStringOption((option) =>
      option
        .setName('서열표레벨')
        .setDescription('예: 15.2')
        .setRequired(false)
        .setMaxLength(20)
    )
    .addIntegerOption((option) =>
      option
        .setName('버튼')
        .setDescription('조회할 버튼')
        .setRequired(false)
        .addChoices(
          { name: '4', value: 4 },
          { name: '5', value: 5 },
          { name: '6', value: 6 },
          { name: '8', value: 8 }
        )
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('곡정보')
    .setDescription('V-ARCHIVE 곡의 4B/5B/6B/8B 난이도를 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('곡명')
        .setDescription('검색할 곡 이름')
        .setRequired(true)
        .setMaxLength(200)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('성과')
    .setDescription('V-ARCHIVE 곡의 개인 기록 성과표를 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('곡명')
        .setDescription('검색할 곡 이름')
        .setRequired(true)
        .setMaxLength(200)
    )
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('V-ARCHIVE 닉네임, 생략하면 연동된 닉네임')
        .setRequired(false)
        .setMaxLength(40)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('레벨성과')
    .setDescription('V-ARCHIVE 레벨별 개인 기록 성과표를 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('레벨')
        .setDescription('난이도 레벨(hd13) 또는 V-ARCHIVE 서열표 레벨(14.1)')
        .setRequired(true)
        .setMaxLength(20)
    )
    .addIntegerOption((option) =>
      option
        .setName('버튼')
        .setDescription('조회할 버튼')
        .setRequired(true)
        .addChoices(
          { name: '4', value: 4 },
          { name: '5', value: 5 },
          { name: '6', value: 6 },
          { name: '8', value: 8 }
        )
    )
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('V-ARCHIVE 닉네임, 생략하면 연동된 닉네임')
        .setRequired(false)
        .setMaxLength(40)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('퀵플')
    .setDescription('TETR.IO 퀵플레이 top 또는 recent 기록의 고도를 이미지로 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 또는 프로필 주소, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .addIntegerOption((option) =>
      option
        .setName('숫자')
        .setDescription('가져올 기록 순번, 기본값은 1')
        .setRequired(false)
        .setMinValue(1)
    )
    .addStringOption((option) =>
      option
        .setName('recent')
        .setDescription('생략하면 top, recent를 고르면 최근 기록 기준으로 가져옵니다.')
        .setRequired(false)
        .addChoices(...quickPlayRecordChoices)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('퀵플기록')
    .setDescription('TETR.IO 퀵플레이 기록 그래프 카드를 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 또는 프로필 주소, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('익스퀵플')
    .setDescription('TETR.IO 익스퍼트 퀵플레이 top 또는 recent 기록의 고도를 이미지로 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 또는 프로필 주소, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .addIntegerOption((option) =>
      option
        .setName('숫자')
        .setDescription('가져올 기록 순번, 기본값은 1')
        .setRequired(false)
        .setMinValue(1)
    )
    .addStringOption((option) =>
      option
        .setName('recent')
        .setDescription('생략하면 top, recent를 고르면 최근 기록 기준으로 가져옵니다.')
        .setRequired(false)
        .addChoices(...quickPlayRecordChoices)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('익스퀵플기록')
    .setDescription('TETR.IO 익스퍼트 퀵플레이 기록 그래프 카드를 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 또는 프로필 주소, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('40라인')
    .setDescription('TETR.IO 40 LINES top 또는 recent 기록의 시간을 이미지로 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 또는 프로필 주소, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .addIntegerOption((option) =>
      option
        .setName('숫자')
        .setDescription('가져올 기록 순번, 기본값은 1')
        .setRequired(false)
        .setMinValue(1)
    )
    .addStringOption((option) =>
      option
        .setName('recent')
        .setDescription('생략하면 top, recent를 고르면 최근 기록 기준으로 가져옵니다.')
        .setRequired(false)
        .addChoices(...quickPlayRecordChoices)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('40l기록')
    .setDescription('TETR.IO 40 LINES 기록 그래프 카드를 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 또는 프로필 주소, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName('표시')
        .setDescription('생략하면 PB 기준 110%까지만, 전부를 고르면 전체 기록을 표시합니다.')
        .setRequired(false)
        .addChoices(...tetrioRecordHistoryDisplayChoices)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('블리츠')
    .setDescription('TETR.IO BLITZ top 또는 recent 기록의 점수를 이미지로 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 또는 프로필 주소, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .addIntegerOption((option) =>
      option
        .setName('숫자')
        .setDescription('가져올 기록 순번, 기본값은 1')
        .setRequired(false)
        .setMinValue(1)
    )
    .addStringOption((option) =>
      option
        .setName('recent')
        .setDescription('생략하면 top, recent를 고르면 최근 기록 기준으로 가져옵니다.')
        .setRequired(false)
        .addChoices(...quickPlayRecordChoices)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('블리츠기록')
    .setDescription('TETR.IO BLITZ 기록 그래프 카드를 보여줍니다.')
    .addStringOption((option) =>
      option
        .setName('닉네임')
        .setDescription('TETR.IO 닉네임 또는 프로필 주소, 생략하면 연동된 계정')
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName('표시')
        .setDescription('생략하면 PB 기준 110%까지만, 전부를 고르면 전체 기록을 표시합니다.')
        .setRequired(false)
        .addChoices(...tetrioRecordHistoryDisplayChoices)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('스타포스')
    .setDescription('스타포스 시뮬레이터를 시작하거나 저장된 진행도를 불러옵니다.')
    .addSubcommand((subcommand) =>
      subcommand
        .setName('시작')
        .setDescription('버튼으로 직접 누르는 스타포스 시뮬레이터를 시작합니다.')
        .addIntegerOption((option) =>
          option
            .setName('장비레벨')
            .setDescription('지원 레벨: 140, 160, 200, 250')
            .setRequired(true)
            .addChoices(
              { name: '140', value: 140 },
              { name: '160', value: 160 },
              { name: '200', value: 200 },
              { name: '250', value: 250 }
            )
        )
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('불러오기')
        .setDescription('저장해 둔 스타포스 진행도를 불러옵니다.')
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('강화랭킹')
    .setDescription('해당 레벨의 스타포스 종료 기록 상위 50명을 보여줍니다.')
    .addIntegerOption((option) =>
      option
        .setName('장비레벨')
        .setDescription('지원 레벨: 140, 160, 200, 250')
        .setRequired(true)
        .addChoices(
          { name: '140', value: 140 },
          { name: '160', value: 160 },
          { name: '200', value: 200 },
          { name: '250', value: 250 }
        )
    )
    .addIntegerOption((option) =>
      option
        .setName('출력수')
        .setDescription('몇 명까지 표시할지, 1명부터 50명까지')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(50)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('개념글지정')
    .setDescription('개념글 채널과 반응 기준을 설정합니다.')
    .setDefaultMemberPermissions(adminOnlyPermission)
    .addChannelOption((option) =>
      option
        .setName('채널')
        .setDescription('개념글을 보낼 채널')
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName('이모지')
        .setDescription('기준으로 삼을 이모지')
        .setRequired(true)
        .setMaxLength(100)
    )
    .addIntegerOption((option) =>
      option
        .setName('개수')
        .setDescription('이 개수 이상 달리면 개념글로 올림')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100)
    )
    .addStringOption((option) =>
      option
        .setName('제외채널')
        .setDescription('쉼표로 구분한 제외 채널 멘션 또는 ID')
        .setRequired(false)
        .setMaxLength(500)
    )
    .addStringOption((option) =>
      option
        .setName('제외카테고리')
        .setDescription('쉼표로 구분한 제외 카테고리 ID')
        .setRequired(false)
        .setMaxLength(500)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('개념글추가')
    .setDescription('개념글 설정을 추가합니다.')
    .setDefaultMemberPermissions(adminOnlyPermission)
    .addChannelOption((option) =>
      option
        .setName('채널')
        .setDescription('개념글을 보낼 채널')
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName('이모지')
        .setDescription('기준으로 삼을 이모지')
        .setRequired(true)
        .setMaxLength(100)
    )
    .addIntegerOption((option) =>
      option
        .setName('개수')
        .setDescription('이 개수 이상 달리면 개념글로 올림')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100)
    )
    .addStringOption((option) =>
      option
        .setName('제외채널')
        .setDescription('쉼표로 구분한 제외 채널 멘션 또는 ID')
        .setRequired(false)
        .setMaxLength(500)
    )
    .addStringOption((option) =>
      option
        .setName('제외카테고리')
        .setDescription('쉼표로 구분한 제외 카테고리 ID')
        .setRequired(false)
        .setMaxLength(500)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('개념글목록')
    .setDescription('등록된 개념글 설정 목록을 봅니다.')
    .setDefaultMemberPermissions(adminOnlyPermission)
    .toJSON(),
  new SlashCommandBuilder()
    .setName('개념글수정')
    .setDescription('기존 개념글 설정을 수정합니다.')
    .setDefaultMemberPermissions(adminOnlyPermission)
    .addIntegerOption((option) =>
      option
        .setName('id')
        .setDescription('수정할 설정 ID')
        .setRequired(true)
        .setMinValue(1)
    )
    .addChannelOption((option) =>
      option
        .setName('채널')
        .setDescription('변경할 출력 채널')
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName('이모지')
        .setDescription('변경할 기준 이모지')
        .setRequired(false)
        .setMaxLength(100)
    )
    .addIntegerOption((option) =>
      option
        .setName('개수')
        .setDescription('변경할 기준 개수')
        .setRequired(false)
        .setMinValue(1)
        .setMaxValue(100)
    )
    .addStringOption((option) =>
      option
        .setName('제외채널')
        .setDescription('변경할 제외 채널 멘션 또는 ID 목록')
        .setRequired(false)
        .setMaxLength(500)
    )
    .addBooleanOption((option) =>
      option
        .setName('제외채널초기화')
        .setDescription('현재 제외 채널을 비움')
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName('제외카테고리')
        .setDescription('변경할 제외 카테고리 ID 목록')
        .setRequired(false)
        .setMaxLength(500)
    )
    .addBooleanOption((option) =>
      option
        .setName('제외카테고리초기화')
        .setDescription('현재 제외 카테고리를 비움')
        .setRequired(false)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('개념글삭제')
    .setDescription('개념글 설정을 삭제합니다.')
    .setDefaultMemberPermissions(adminOnlyPermission)
    .addIntegerOption((option) =>
      option
        .setName('id')
        .setDescription('삭제할 설정 ID')
        .setRequired(true)
        .setMinValue(1)
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName('개념글테스트')
    .setDescription('개념글 설정 채널로 테스트 카드를 보냅니다.')
    .setDefaultMemberPermissions(adminOnlyPermission)
    .addIntegerOption((option) =>
      option
        .setName('id')
        .setDescription('테스트할 설정 ID')
        .setRequired(true)
        .setMinValue(1)
    )
    .toJSON(),
  ];
}

const dailyPuzzleAnnouncementCommand = new SlashCommandBuilder()
  .setName('일일퍼즐공지')
  .setDescription('일일퍼즐지정된 채널들에 수동 공지를 보냅니다.')
  .addStringOption((option) =>
    option
      .setName('내용')
      .setDescription('전송할 공지 내용')
      .setRequired(true)
      .setMaxLength(1800)
  )
  .toJSON();

const commands = buildSlashCommands();

function commandKey(command) {
  return `${command?.type ?? 1}:${command?.name ?? ''}`;
}

function buildPreservingCommandPlan(existing, desired) {
  if (!Array.isArray(existing) || !Array.isArray(desired)) {
    throw new Error('Cannot compare Discord commands');
  }

  const desiredByKey = new Map(desired.map((command) => [commandKey(command), command]));
  const existingByKey = new Map(existing.map((command) => [commandKey(command), command]));
  const body = [];
  const preserved = [];
  const replaced = [];
  const added = [];

  for (const command of existing) {
    const key = commandKey(command);
    if (desiredByKey.has(key)) {
      body.push(desiredByKey.get(key));
      replaced.push(command.name);
    } else {
      body.push(command);
      preserved.push(command.name);
    }
  }

  for (const command of desired) {
    if (!existingByKey.has(commandKey(command))) {
      body.push(command);
      added.push(command.name);
    }
  }

  return {
    body,
    added,
    preserved,
    replaced,
    deleted: [],
  };
}

function getGlobalRegistrationPlan(existing) {
  const entryPoints = existing.filter((command) => command.type === 4);

  if (entryPoints.length !== 1) {
    throw new Error(
      `Expected one Activity Entry Point, found ${entryPoints.length}`
    );
  }

  const entry = entryPoints[0];

  if (![1, 2].includes(entry.handler ?? 2)) {
    throw new Error('Unexpected Activity handler');
  }

  const preservedEntryPoint = {
    name: entry.name,
    description: entry.description || 'Launch Activity',
    type: 4,
    handler: entry.handler ?? 2,
    ...(entry.name_localizations
      ? { name_localizations: entry.name_localizations } : {}),
    ...(entry.description_localizations
      ? { description_localizations: entry.description_localizations } : {}),
    ...(Array.isArray(entry.contexts)
      ? { contexts: entry.contexts } : {}),
    ...(Array.isArray(entry.integration_types)
      ? { integration_types: entry.integration_types } : {}),
  };

  return buildPreservingCommandPlan(existing, [...commands, preservedEntryPoint]);
}

function getGuildRegistrationPlan(existing, additions = []) {
  return buildPreservingCommandPlan(existing, additions);
}

async function registerSlashCommands(options = {}) {
  const token = options.token ?? DISCORD_TOKEN;
  const clientId = options.clientId ?? CLIENT_ID;
  const targetGuildId = options.guildId ?? guildId;

  if (!options.rest && (!token || !clientId)) {
    throw new Error('DISCORD_TOKEN and CLIENT_ID must be set in .env');
  }

  const rest = options.rest ?? new REST({ version: '10' }).setToken(token);
  const log = options.log ?? console.log;

  log(`Registering ${commands.length} global slash command(s)...`);

  const existing = await rest.get(
    Routes.applicationCommands(clientId)
  );

  if (!Array.isArray(existing)) {
    throw new Error('Cannot inspect Discord commands');
  }

  const guildIds = new Set();
  if (targetGuildId) guildIds.add(targetGuildId);
  guildIds.add(dailyPuzzleAnnouncementGuildId);

  const globalPlan = getGlobalRegistrationPlan(existing);
  const guildPlans = new Map();

  for (const currentGuildId of guildIds) {
    const guildExisting = await rest.get(
      Routes.applicationGuildCommands(clientId, currentGuildId)
    );
    if (!Array.isArray(guildExisting)) {
      throw new Error(`Cannot inspect Discord commands for guild ${currentGuildId}`);
    }

    const additions = currentGuildId === dailyPuzzleAnnouncementGuildId
      ? [dailyPuzzleAnnouncementCommand]
      : [];
    guildPlans.set(currentGuildId, getGuildRegistrationPlan(guildExisting, additions));
  }

  const plans = [
    { scope: 'global', plan: globalPlan },
    ...[...guildPlans].map(([currentGuildId, plan]) => ({
      scope: `guild:${currentGuildId}`,
      plan,
    })),
  ];
  for (const { scope, plan } of plans) {
    if (plan.deleted.length > 0) {
      throw new Error(`Refusing to delete existing ${scope} commands: ${plan.deleted.join(', ')}`);
    }
    log(
      `[COMMAND PLAN] ${scope}: `
      + `add=[${plan.added.join(', ')}], `
      + `replace=[${plan.replaced.join(', ')}], `
      + `preserve=[${plan.preserved.join(', ')}], delete=[]`
    );
  }

  await rest.put(Routes.applicationCommands(clientId), {
    body: globalPlan.body,
  });
  log('Global slash commands registered. They can take up to an hour to appear.');

  for (const [currentGuildId, plan] of guildPlans) {
    await rest.put(Routes.applicationGuildCommands(clientId, currentGuildId), { body: plan.body });
    log(`Guild slash commands registered for ${currentGuildId}.`);
  }
}

const isMainModule = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  try {
    await registerSlashCommands();
  } catch (error) {
    console.error('Failed to register slash commands:');
    console.error(error);
    process.exit(1);
  }
}

export {
  buildSlashCommands,
  commands,
  dailyPuzzleAnnouncementCommand,
  buildPreservingCommandPlan,
  getGlobalRegistrationPlan,
  getGuildRegistrationPlan,
  registerSlashCommands,
};
