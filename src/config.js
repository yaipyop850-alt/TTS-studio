/* ===== 설정 블록: 다른 용도로 쓸 때는 여기만 고치면 됩니다 ===== */
const CONFIG = {
  appName: '소리 원고 Studio',
  version: '11.0.0',
  date: '2026-12-23',

  // 기본 목소리와 화자 (화자는 앱 화면에서도 더하고 뺄 수 있음)
  defaultVoice: 'ko-KR-SunHiNeural',
  speakers: [
    { tag: 'A', voice: 'ko-KR-SunHiNeural' },
    { tag: 'B', voice: 'ko-KR-InJoonNeural' },
    { tag: 'C', voice: 'ko-KR-HyunsuMultilingualNeural' }
  ],
  presets: {
    default: { rate: 0, pitch: 0, volume: 0, pause: 1, paraPause: 0.4 },
    news: { rate: 8, pitch: -2, volume: 0, pause: 0.5, paraPause: 0.6 },
    calm: { rate: -10, pitch: -4, volume: 0, pause: 1, paraPause: 0.8 },
    fast: { rate: 25, pitch: 2, volume: 0, pause: 0.5, paraPause: 0.2 },
    story: { rate: -6, pitch: 4, volume: 0, pause: 1.5, paraPause: 1 }
  },

  // 원고 나누기와 재생
  firstPartChars: 140,   // 첫 부분은 짧게 잘라 소리가 빨리 나오게 함
  partChars: 380,        // 그다음 부분의 길이
  prefetch: 2,           // 미리 만들어 둘 부분 수
  joinGap: 0.35,         // 쉼 표시 없이 이어지는 문장과 화자 사이의 간격(초)
  loudness: -16,         // 음량 맞추기 목표(LUFS)
  subtitleChars: 14,     // 짧은 자막 한 줄의 글자 수
  cacheMB: 80,           // 받아 둔 음성을 이 창에 보관하는 양

  // 기기 저장 (v10에서 쓰던 원고와 설정을 그대로 이어 씀)
  stateKey: 'tts_studio_v4',
  projectsKey: 'tts_studio_projects_v4',
  saveDelayMs: 400,

  // 음성 서버: Edge의 "소리 내어 읽기"가 쓰는 비공식 통로. 바뀌면 여기를 고침
  engine: {
    socket: 'wss://api.msedgeservices.com/tts/cognitiveservices/websocket/v1',
    voices: 'https://speech.platform.bing.com/consumer/speech/synthesize/readaloud/voices/list',
    token: '6A5AA1D4EAFF4E9FB37E23D68491D6F4', // Edge에 공통으로 쓰이는 공개 값(개인 키 아님)
    gecVersion: '1-155.0.4283.45',
    format: 'audio-24khz-96kbitrate-mono-mp3',
    sampleRate: 24000
  }
};
