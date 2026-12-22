# 소리 원고 Studio

원고를 Microsoft Edge의 음성으로 읽어 주고 음성 파일과 자막으로 저장하는 한 파일짜리 웹앱입니다.

## 쓰는 방법

1. 웹 주소(GitHub Pages)로 바로 열거나 `index.html`을 내려받습니다.
2. **Microsoft Edge**로 엽니다. 다른 브라우저에서는 음성 서버가 응답하지 않을 수 있습니다.
3. 휴대폰에서 다른 브라우저로 열면 **Edge로 열기** 단추가 나옵니다. Edge 앱이 깔려 있어야 합니다.

원고와 설정은 연 브라우저에만 저장됩니다.

## 개인정보 주의

- 원고는 음성을 만들 때 Microsoft 서버로 전송됩니다. 학생 이름과 정보, 상담 기록, 시험 문항은 넣지 마세요.
- 이 저장소는 공개되어 있습니다. 원고, 음성 파일, 학생 자료, 비밀 키를 올리지 마세요.

## 알아 둘 점

- 음성은 Edge의 "소리 내어 읽기"가 쓰는 비공식 통로로 받습니다. 예고 없이 막힐 수 있습니다.
- 만든 음성을 공개 영상에 쓰려면 Microsoft의 이용 조건을 먼저 확인하세요.

## 고치는 방법

`index.html`은 `src/`의 네 파일과 `vendor/`의 부품을 합쳐 만든 결과입니다. 직접 고치지 말고 `src/`를 고친 뒤 합칩니다.

```
python3 build.py
```

- 기본 목소리, 화자, 음량 기준, 저장 용량은 `src/config.js`에서 바꿉니다.
- 버전과 날짜도 `src/config.js`에 적습니다. `version.json`은 합칠 때 함께 만들어집니다.

## 함께 넣은 외부 부품

- [lamejs](https://github.com/zhuker/lamejs) 1.2.1: MP3 변환, LGPL-3.0 (`vendor/lamejs-LICENSE.txt`)
- [Pretendard](https://github.com/orioncactus/pretendard) 1.3.9: 글꼴, SIL Open Font License 1.1 (`vendor/pretendard-LICENSE.txt`). 자주 쓰는 한글만 추렸습니다.
