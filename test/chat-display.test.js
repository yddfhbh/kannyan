import test from 'node:test';
import assert from 'node:assert/strict';
import { formatChatDisplayAnswer } from '../src/chat-display.js';
import { validateChatCitationsWithStatus } from '../src/chat-evidence.js';
import { runtime } from '../scripts/lib/chat-verification-runtime.js';

const message = question => ({content:`%${question}`,author:{id:'test',username:'test'},guildId:'g',channelId:'c',client:{user:{username:'깐냥'}},attachments:new Map(),channel:{send:async()=>{}}});
test('chat display preserves body links and suppresses previews only for source URLs', () => {
  const bodyUrl = 'https://body.test/page';
  const weatherUrl = 'https://www.weather.go.kr/w/forecast/notice.do?stnId=159';
  const parenthesizedUrl = 'https://source.test/a_(b)';
  const displayed = formatChatDisplayAnswer([
    '본문 링크: ' + bodyUrl,
    '[기상청](' + weatherUrl + ')',
    '',
    '출처:',
    '1. 기상청 - ' + weatherUrl,
    '2. 참고 자료 - ' + parenthesizedUrl,
    'https://source.test/standalone',
  ].join('\n'));

  assert.ok(displayed.includes('본문 링크: ' + bodyUrl));
  assert.ok(displayed.includes('[기상청](' + weatherUrl + ')'));
  assert.ok(displayed.includes('1. 기상청 - <' + weatherUrl + '>'));
  assert.ok(displayed.includes('2. 참고 자료 - <' + parenthesizedUrl + '>'));
  assert.ok(displayed.includes('<https://source.test/standalone>'));
  const sourceSection = displayed.split('출처:')[1] ?? '';
  assert.doesNotMatch(sourceSection.replace(/<https?:\/\/[^>]+>/g, ''), /https?:\/\//);
});

test('source Markdown destinations and labels survive without previews; ordinary lists and code stay intact', () => {
  assert.equal(formatChatDisplayAnswer("본문 링크: https://body.test/page\n[기상청](https://source.test/a)\n\n출처:\n1. 기상청 - https://source.test/a\n2. [문서](https://source.test/a_(b(c))?q=1&x=2)\nhttps://source.test/standalone"), "본문 링크: https://body.test/page\n[기상청](https://source.test/a)\n\n출처:\n1. 기상청 - <https://source.test/a>\n2. 문서 — <https://source.test/a_(b(c))?q=1&x=2>\n<https://source.test/standalone>");
  assert.equal(formatChatDisplayAnswer("출처: 있구나냥 https://example.test/입니다냥"), "출처: 있구나냥 <https://example.test/입니다냥>");
  assert.equal(formatChatDisplayAnswer("**출처:**\n⠀\n- [문서](<https://source.test/a_(b)> \"제목\")\n- www.source.test/b"), "**출처:**\n⠀\n- 문서 — <https://source.test/a_(b)>\n- <https://www.source.test/b>");
  assert.equal(formatChatDisplayAnswer("설명\nhttps://source.test/a"), "설명\n<https://source.test/a>");
  assert.equal(formatChatDisplayAnswer("제목: 공식 안내\nURL: https://source.test/a_(b)."), "제목: 공식 안내\nURL: <https://source.test/a_(b)>.");
  assert.equal(formatChatDisplayAnswer("- 본문 링크 https://body.test/a\n출처: [1](https://source.test/a), [2](https://source.test/b)"), "- 본문 링크 https://body.test/a\n출처: 1 — <https://source.test/a>, 2 — <https://source.test/b>");
  assert.equal(formatChatDisplayAnswer("출처: [https://source.test/a]"), "출처: [<https://source.test/a>]");
  assert.equal(formatChatDisplayAnswer("출처: `https://code.test/a` https://source.test/a"), "출처: `https://code.test/a` <https://source.test/a>");
  assert.equal(formatChatDisplayAnswer("```txt\n출처: https://code.test/a\n\n\n```"), "```txt\n출처: https://code.test/a\n\n\n```");
  assert.equal(formatChatDisplayAnswer("공식 패치 노트 페이지(https://tetr.io/about/patchnotes/) 직접 확인해보는 것을 추천한다냥."), "공식 패치 노트 페이지(https://tetr.io/about/patchnotes/) 직접 확인해보는 것을 추천한다냥.");
  const input = '출처: [문서](https://source.test/a_(b))';
  assert.equal(formatChatDisplayAnswer(formatChatDisplayAnswer(input)), formatChatDisplayAnswer(input));
});

test('standalone and URL-labelled sources remain clickable without previews', () => {
  assert.equal(formatChatDisplayAnswer('설명\nhttps://source.test/a'),
    '설명\n<https://source.test/a>');
  assert.equal(formatChatDisplayAnswer('제목: 공식 안내\nURL: https://source.test/a_(b).'),
    '제목: 공식 안내\nURL: <https://source.test/a_(b)>.');
});

test('fabricated citations are rejected and verified manifest links remain clickable', () => {
  const evidence = '[1] 제목: ETS 안내\nURL: https://www.ets.org/fees\n확인한 본문: ETS 등록비는 장소별 안내다.';
  const invalid = validateChatCitationsWithStatus('응시료는 999원이다. https://fake.test', evidence);
  assert.equal(invalid.valid,false);
  assert.match(formatChatDisplayAnswer(invalid.answer),/확인하지 못/);
  const valid = validateChatCitationsWithStatus('ETS 등록비는 장소별 안내다.', evidence);
  assert.equal(valid.valid,true);
  assert.equal(valid.reason,'supported-manifest-attached');
  assert.match(valid.answer,/https:/);
  assert.match(formatChatDisplayAnswer(valid.answer), /<https:\/\/www\.ets\.org\/fees>/);
  assert.match(evidence,/https:/);
});
test('fact and partial delivery retain verified answers with clickable source links', async () => {
  for (const source of ['chat-news','chat-wiki-age','chat-no-evidence','chat-web-age']) {
    const r=runtime();
    const answer='ETS 공식 안내 기준 시험 장소를 선택해야 한다냥. 금액은 확인하지 못했다냥.\nhttps://www.ets.org/fees';
    await r.context.sendChatFactReply(message('질문'),'질문',answer,new Date(),source);
    assert.match(r.sent[0], /<https:\/\/www\.ets\.org\/fees>/);
    assert.match(r.sent[0],/금액은 확인하지 못/);
    assert.equal(r.stored[1].text,answer);
  }
});
test('ordinary generated chat delivery preserves clickable body links', async () => {
  const r=runtime({localAnswer:'확인한 설명 [자료](https://source.test)이다냥.'});
  await r.context.handleGeminiFallbackMessage(message('안녕'));
  assert.match(r.sent[0],/확인한 설명 \[자료\]\(https:\/\/source\.test\)이다냥\./);
  assert.match(r.stored[1].text,/https:/);
});

test('inline body URLs remain visible and clickable', () => {
  const answer = '공식 패치 노트 페이지(https://tetr.io/about/patchnotes/) 직접 확인해보는 것을 추천한다냥.';
  assert.equal(formatChatDisplayAnswer(answer), answer);
});

test('captured KMA mixed evidence reaches delivery with issue time distinct from target day', async () => {
  const fs=await import('node:fs');
  const {extractKmaDailyForecast}=await import('../src/evidence-review.js');
  const log=JSON.parse(fs.readFileSync(new URL('./fixtures/chat-common-recheck-20261017.json',import.meta.url))).mixed;
  const read=log.reads[0];
  const source={url:read.fetchedUrl,title:read.extractedTitle,discoveredTitle:read.searchTitle,pageText:read.extractedBody,metadataText:read.extractedMetadata,evidenceKind:'body'};
  const review=extractKmaDailyForecast(log.question,source,log.now);
  assert.ok(review);
  const data={status:'success',results:[{...source,bodyReview:{...review,relevant:true,requestSatisfied:true}}],context:source.pageText};
  const r=runtime({search:data,localAnswer:'나는 CODEX가 만든 챗봇 깐냥이다냥.',plan:{mode:'search',query:'부산 날씨',purpose:'오늘 예보',externalPrompt:'오늘 부산 날씨',localPrompt:'너 누구야?'}});
  await r.context.handleGeminiFallbackMessage(message(log.question),{now:new Date(log.now)});
  assert.match(r.sent[0],/CODEX.*깐냥/);
  assert.match(r.sent[0],/17일[^]*가끔 구름많다가 밤부터 흐려짐/);
  assert.match(r.sent[0],/발표/);
  assert.ok(r.sent[0].includes('<' + source.url + '>'), r.sent[0]);
  assert.ok(r.stored.at(-1).text.includes(source.url));
  assert.doesNotMatch(r.sent[0].replace(/<https?:\/\/[^>]+>/g,''), /https?:\/\//);
  assert.doesNotMatch(r.sent[0], /18일|10~50mm/);
  assert.match(r.stored.at(-1).text,/https:/);
  assert.equal(data.results[0].pageText,source.pageText);
});

test('ETS scoped partial delivery never invents an amount and preserves the internal quote and URL', async () => {
  const quote='등록비를 확인하려면 시험 장소를 선택하세요.';
  const url='https://www.kr.ets.org/toefl/test-takers/ibt/register/fees.html';
  const search={status:'sourced-partial',results:[],bodyVerification:{scopeEvidence:[{scope:'location-dependent-registration-fee',quote,url}],originalQuestion:'토플 응시료가 얼마야?'}};
  const r=runtime({search,localAnswer:'',plan:{mode:'search',query:'토플 응시료',purpose:'요금 확인',externalPrompt:'토플 응시료가 얼마야?'}});
  await r.context.handleGeminiFallbackMessage(message('토플 응시료가 얼마야?'));
  assert.match(r.sent[0],/ETS 공식 안내/);
  assert.match(r.sent[0],/기본 응시료 금액은 확인하지 못/);
  assert.match(r.sent[0],/국가·지역/);
  assert.match(r.sent[0], /<https:\/\/www\.kr\.ets\.org\/toefl\/test-takers\/ibt\/register\/fees\.html>/);
  assert.doesNotMatch(r.sent[0].replace(/<https?:\/\/[^>]+>/g,''), /https?:\/\//);
  assert.doesNotMatch(r.sent[0], /\d+\s*(?:원|달러|USD|KRW)/);
  assert.ok(r.stored.at(-1).text.includes(url));
  assert.ok(r.stored.at(-1).text.includes(quote));
});
