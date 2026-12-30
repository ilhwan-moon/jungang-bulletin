(function () {
  'use strict';
  var CFG = window.BULLETIN_CONFIG || {};
  if (CFG.PENDING || CFG.PICK) return;   // 준비 중인 교회: 안내 화면만 (churches.js가 그린다). 다른 교회 데이터를 읽지 않는다.
  var LANGS = (CFG.LANGS && CFG.LANGS.length ? CFG.LANGS : ['ko', 'en', 'es']).slice();   // 교회별 지원 언어(샌프란시스코: ko·en)
  var LANG_NAME = { ko: '한국어', en: 'English', es: 'Español', zh: '中文' };

  var T = {
    ko: {
      bulletin: '주일 모바일 소식지', textSize: '글씨 크기', settings: '계정·설정', welcome: '처음 오셨네요! 편한 언어와 글씨 크기를 골라 주세요.', langLbl: '언어', screenLbl: '화면', myChurch: '내 교회', myChurchNote: '이 기기와 로그인한 계정에 기억돼요. 바꾸려면 여기서만 바꿀 수 있어요.', otherChurch: '다른 교회 소식 보기', otherNote: '잠깐 둘러보는 거예요. 내 교회는 바뀌지 않아요.', backMine: '내 교회로 돌아가기', visitingTpl: '{c} 소식을 둘러보는 중이에요', mineSet: '내 교회를 바꿨어요', done: '완료', themeShort: { auto: '자동', light: '밝게', dark: '어둡게' }, sizeHint: '오른쪽 위 계정·설정에서 글씨를 키울 수 있어요.', ok: '알겠어요', themeN: { auto: '화면: 자동', light: '화면: 밝게', dark: '화면: 어둡게' }, textSizeN: ['보통 글씨', '큰 글씨', '아주 큰 글씨'],
      prev: '지난주', next: '다음주', latest: '최신 소식지', thisWeek: '이번 주일',
      sermon: '주일 말씀', scripture: '본문', preacher: '설교', hymns: '찬양', order: '예배 순서 전체 보기',
      memory: '이번 주 암송 말씀', present: '스크린에 띄우기', presentTip: '스크린에 띄우기 · 대강당 스크린용 발표 화면 (새 창)', practice: '암송 연습', practiceHint: '가려진 단어를 눌러서 확인해 보세요.',
      news: '교회 소식', schedule: '일정', serve: '봉사 안내', prayer: '기도 제목', original: '원본 소식지',
      openOriginal: '{lang} 원본 보기', rawText: '소식지 전체 글 보기', findName: '내 이름 찾기', findPh: '이름으로 찾기 (예: 김영희)',
      share: '공유하기', qr: 'QR 코드', qrTitle: '휴대폰 카메라로 찍으면 소식지가 열립니다', close: '닫기', toTop: '맨 위로',
      copied: '링크를 복사했습니다', updated: '마지막 업데이트', checked: '마지막 확인',
      nav: { weekplan: '주간', monthplan: '월간', offering: '헌금', sermon: '말씀', memory: '암송', readings: '묵상', news: '소식', schedule: '일정', serve: '봉사', prayer: '기도' },
      none: '이번 주에는 내용이 없습니다.', noBulletin: '이번 주 소식지가 아직 올라오지 않았습니다. 토요일·주일에 자동으로 업데이트됩니다.',
      fallback: '{lang} 소식지가 아직 없어 {other}(으)로 보여 드립니다.', demo: '예시 화면입니다. 실제 소식지가 연결되면 자동으로 바뀝니다.',
      stale: '새 소식 확인 중…', offline: '인터넷에 연결되어 있지 않습니다.', failed: '새 소식을 불러오지 못했습니다.', previous: '아래는 이전 소식입니다: {date} 소식지', savedAt: '(저장: {time})', missed: '{date} 소식지는 불러오지 못했습니다.', savedTag: '이전 소식', loading: '불러오는 중…', noName: '찾는 이름이 없습니다.',
      fromLang: '({lang})', sundayFmt: '{date} 주일',
      location: '장소', serviceTimes: '예배 시간', fellowship: '예배 후 교제', memoryApp: '성구암송 앱에서 보기', memoryNext: '다음 주 암송 미리 보기', memoryLast: '지난주 암송 다시 보기', readings: '이번 주 묵상 말씀', planNote: '이번 주 소식지가 아직 없어 <b>묵상 일정표</b>로 보여 드려요 ({range})', review: '복습/묵상', readHint: '장을 누르면 <b>매일 성경</b> 앱에서 바로 읽고, 동그라미로 읽음 표시를 해요', readBtn: '읽기', readerClose: '닫기 ✕', readerSource: '성경전서 개역한글판 · 대한성서공회', readerFail: '말씀을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.', readerTip: '👇 읽을 장을 <b>누르면</b> 말씀이 펼쳐집니다', rcOpen: '눌러서 읽기', rcClose: '접기', rcNext: '다음 읽기', verses: '절', updatedReload: '새 내용으로 바뀌었습니다', loadingShort: '불러오는 중…',
      meetings: '정기 모임', installTitle: '휴대폰 홈 화면에 소식지 추가', installSub: '앱처럼 한 번에 열 수 있어요', installed: '홈 화면에 추가되었습니다',
      iosTitle: '🍎 아이폰: 홈 화면에 추가하기', iosSteps: ['사파리 아래 <b>주소창 왼쪽 아이콘</b> {menu} 을 누르세요', '메뉴에서 <b>「공유」</b>를 누르세요', '목록을 위로 올려 <b>「홈 화면에 추가」</b>를 누르세요', '오른쪽 위 <b>「추가」</b>를 누르면 끝!'],
      andTitle: '🤖 안드로이드: 홈 화면에 추가하기', andSteps: ['크롬 오른쪽 위 <b>⋮ (점 3개)</b> 를 누르세요', '<b>「홈 화면에 추가」</b> 또는 <b>「앱 설치」</b>를 누르세요', '<b>「설치」</b>(또는 「추가」)를 누르면 끝!'],
      inappTitle: '먼저 사파리/크롬으로 열어 주세요', inappSteps: ['오른쪽 위(또는 아래) <b>메뉴</b>를 누르세요', '<b>「다른 브라우저로 열기」</b> 또는 <b>「Safari로 열기」</b>를 누르세요', '열린 화면에서 이 버튼을 다시 누르세요'], watchVideo: '주일말씀 영상 보기', watchLive: '지금 라이브로 보기', playLive: '생방송 미리보기 재생', ytChannel: '교회 유튜브 채널 보기', ytOpen: '누르면 유튜브로 연결됩니다', monthlyServe: '이달의 봉사', thisWeekServe: '이번 주', nextWeekServe: '다음 주', today: '오늘', tomorrow: '내일',
    },
    en: {
      bulletin: 'Sunday Mobile Newsletter', textSize: 'Text size', settings: 'Account & settings', welcome: 'Welcome! Choose your language and text size.', langLbl: 'Language', screenLbl: 'Display', myChurch: 'My church', myChurchNote: 'Remembered on this device and your signed-in account. It changes only here.', otherChurch: 'View another church’s news', otherNote: 'Just a visit. Your church stays the same.', backMine: 'Back to my church', visitingTpl: 'Viewing news from {c}', mineSet: 'My church updated', done: 'Done', themeShort: { auto: 'Auto', light: 'Light', dark: 'Dark' }, sizeHint: 'Choose a larger text size in Account & settings.', ok: 'Got it', themeN: { auto: 'Theme: Auto', light: 'Theme: Light', dark: 'Theme: Dark' }, textSizeN: ['Normal text', 'Large text', 'Extra large'],
      prev: 'Prev', next: 'Next', latest: 'Latest newsletter', thisWeek: 'This Sunday',
      sermon: "Sunday Message", scripture: 'Scripture', preacher: 'Speaker', hymns: 'Hymns & Songs', order: 'Full order of worship',
      memory: 'Memory Verse of the Week', present: 'Show on screen', presentTip: 'Show on screen · presentation for the sanctuary screen (new window)', practice: 'Practice', practiceHint: 'Tap a hidden word to reveal it.',
      news: 'Announcements', schedule: 'Schedule', serve: 'Volunteers', prayer: 'Prayer Requests', original: 'Original Newsletter',
      openOriginal: 'Open {lang} original', rawText: 'Show full newsletter text', findName: 'Find my name', findPh: 'Search by name',
      share: 'Share', qr: 'QR code', qrTitle: 'Scan with your phone camera to open', close: 'Close', toTop: 'Top',
      copied: 'Link copied', updated: 'Last updated', checked: 'Last checked',
      nav: { weekplan: 'Week', monthplan: 'Month', offering: 'Give', sermon: 'Message', memory: 'Memory', readings: 'Reading', news: 'News', schedule: 'Schedule', serve: 'Serve', prayer: 'Prayer' },
      none: 'Nothing this week.', noBulletin: "This week's newsletter isn't posted yet. It updates automatically on Saturday and Sunday.",
      fallback: 'No {lang} newsletter yet — showing {other}.', demo: 'Sample preview. It will switch to the real newsletter once connected.',
      stale: 'Checking for updates…', offline: "You're offline.", failed: "Couldn't load the latest news.", previous: 'Below is earlier news: newsletter for {date}', savedAt: '(saved {time})', missed: "Couldn't load the newsletter for {date}.", savedTag: 'Earlier news', loading: 'Loading…', noName: 'No matching name.',
      fromLang: '({lang})', sundayFmt: '{date}',
      location: 'Location', serviceTimes: 'Service times', fellowship: 'After service', memoryApp: 'Open in Memory Verse app', memoryNext: 'Preview next week’s verse', memoryLast: 'Review last week’s verse', readings: 'This Week’s Meditation Chapters', planNote: 'No newsletter yet this week. Showing the <b>reading plan</b> ({range})', review: 'Review/Meditation', readHint: 'Tap a chapter to read it in the <b>Daily Bible</b> app, and the circle to mark it read', readBtn: 'Read', readerClose: 'Close ✕', readerSource: '', readerFail: 'Could not load the passage.', readerTip: '', rcOpen: 'Tap to read', rcClose: 'Close', rcNext: 'Next', verses: 'verses', updatedReload: 'Updated to the latest version', loadingShort: 'Loading…',
      meetings: 'Regular meetings', installTitle: 'Add newsletter to Home Screen', installSub: 'Open it like an app, in one tap', installed: 'Added to Home Screen',
      iosTitle: '🍎 iPhone: Add to Home Screen', iosSteps: ['Tap the <b>icon on the left of the address bar</b> {menu} at the bottom of Safari', 'Tap <b>“Share”</b> in the menu', 'Scroll up and tap <b>“Add to Home Screen”</b>', 'Tap <b>“Add”</b> at the top right. Done!'],
      andTitle: '🤖 Android: Add to Home Screen', andSteps: ['Tap <b>⋮ (3 dots)</b> at the top right of Chrome', 'Tap <b>“Add to Home screen”</b> or <b>“Install app”</b>', 'Tap <b>“Install”</b> (or “Add”). Done!'],
      inappTitle: 'Please open in Safari/Chrome first', inappSteps: ['Tap the <b>menu</b> at the top (or bottom) right', 'Tap <b>“Open in browser”</b> or <b>“Open in Safari”</b>', 'Then tap this button again'], watchVideo: 'Watch the sermon', watchLive: 'Watch live now', playLive: 'Play live preview', ytChannel: 'Church YouTube channel', ytOpen: 'Opens in YouTube', monthlyServe: 'This month', thisWeekServe: 'This week', nextWeekServe: 'Next week', today: 'Today', tomorrow: 'Tomorrow',
    },
    es: {
      bulletin: 'Boletín Dominical Móvil', textSize: 'Tamaño de letra', settings: 'Cuenta y ajustes', welcome: '¡Bienvenido! Elija su idioma y tamaño de letra.', langLbl: 'Idioma', screenLbl: 'Pantalla', myChurch: 'Mi iglesia', myChurchNote: 'Se recuerda en este dispositivo y en su cuenta. Solo se cambia aquí.', otherChurch: 'Ver noticias de otra iglesia', otherNote: 'Solo una visita. Su iglesia no cambia.', backMine: 'Volver a mi iglesia', visitingTpl: 'Viendo noticias de {c}', mineSet: 'Iglesia actualizada', done: 'Listo', themeShort: { auto: 'Auto', light: 'Claro', dark: 'Oscuro' }, sizeHint: 'Elija una letra más grande en Cuenta y ajustes.', ok: 'Entendido', themeN: { auto: 'Tema: automático', light: 'Tema: claro', dark: 'Tema: oscuro' }, textSizeN: ['Letra normal', 'Letra grande', 'Letra muy grande'],
      prev: 'Anterior', next: 'Siguiente', latest: 'Boletín más reciente', thisWeek: 'Este domingo',
      sermon: 'Mensaje Dominical', scripture: 'Texto', preacher: 'Predicador', hymns: 'Himnos y alabanzas', order: 'Orden del culto completo',
      memory: 'Versículo para memorizar', present: 'Mostrar en pantalla', presentTip: 'Mostrar en pantalla · presentación para el santuario (nueva ventana)', practice: 'Practicar', practiceHint: 'Toca una palabra oculta para verla.',
      news: 'Anuncios', schedule: 'Calendario', serve: 'Voluntarios', prayer: 'Peticiones de oración', original: 'Boletín original',
      openOriginal: 'Ver original en {lang}', rawText: 'Ver todo el texto del boletín', findName: 'Buscar mi nombre', findPh: 'Buscar por nombre',
      share: 'Compartir', qr: 'Código QR', qrTitle: 'Escanea con la cámara del teléfono', close: 'Cerrar', toTop: 'Arriba',
      copied: 'Enlace copiado', updated: 'Última actualización', checked: 'Última revisión',
      nav: { weekplan: 'Semana', monthplan: 'Mes', offering: 'Ofrenda', sermon: 'Mensaje', memory: 'Memorizar', readings: 'Lectura', news: 'Anuncios', schedule: 'Calendario', serve: 'Servir', prayer: 'Oración' },
      none: 'Nada esta semana.', noBulletin: 'El boletín de esta semana aún no está publicado. Se actualiza automáticamente sábado y domingo.',
      fallback: 'Aún no hay boletín en {lang}; se muestra en {other}.', demo: 'Vista de ejemplo. Cambiará al boletín real cuando esté conectado.',
      stale: 'Buscando novedades…', offline: 'Sin conexión.', failed: 'No se pudieron cargar las novedades.', previous: 'Abajo hay noticias anteriores: boletín del {date}', savedAt: '(guardado: {time})', missed: 'No se pudo cargar el boletín del {date}.', savedTag: 'Anterior', loading: 'Cargando…', noName: 'No se encontró el nombre.',
      fromLang: '({lang})', sundayFmt: '{date}',
      location: 'Lugar', serviceTimes: 'Horario', fellowship: 'Después del culto', memoryApp: 'Abrir en la app de memorización', memoryNext: 'Ver versículo de la próxima semana', memoryLast: 'Repasar versículo de la semana pasada', readings: 'Lectura de la semana', planNote: 'Aún no hay boletín esta semana. Se muestra el <b>plan de lectura</b> ({range})', review: 'Repaso/Meditación', readHint: 'Toque un capítulo para leerlo en la app <b>Biblia diaria</b> y el círculo para marcarlo', readBtn: 'Leer', readerClose: 'Cerrar ✕', readerSource: '', readerFail: 'No se pudo cargar el pasaje.', readerTip: '', rcOpen: 'Toque para leer', rcClose: 'Cerrar', rcNext: 'Siguiente', verses: 'versículos', updatedReload: 'Actualizado a la última versión', loadingShort: 'Cargando…',
      meetings: 'Reuniones regulares', installTitle: 'Agregar boletín a la pantalla de inicio', installSub: 'Ábralo como una app, con un toque', installed: 'Agregado a la pantalla de inicio',
      iosTitle: '🍎 iPhone: Agregar a inicio', iosSteps: ['Toque el <b>ícono a la izquierda de la barra de dirección</b> {menu} abajo en Safari', 'Toque <b>«Compartir»</b> en el menú', 'Deslice y toque <b>«Agregar a inicio»</b>', 'Toque <b>«Agregar»</b> arriba a la derecha. ¡Listo!'],
      andTitle: '🤖 Android: Agregar a inicio', andSteps: ['Toque <b>⋮ (3 puntos)</b> arriba a la derecha en Chrome', 'Toque <b>«Agregar a la pantalla principal»</b> o <b>«Instalar app»</b>', 'Toque <b>«Instalar»</b> (o «Agregar»). ¡Listo!'],
      inappTitle: 'Primero ábralo en Safari/Chrome', inappSteps: ['Toque el <b>menú</b> arriba (o abajo) a la derecha', 'Toque <b>«Abrir en el navegador»</b> o <b>«Abrir en Safari»</b>', 'Luego toque este botón otra vez'], watchVideo: 'Ver el sermón', watchLive: 'Ver en vivo ahora', playLive: 'Reproducir vista previa en vivo', ytChannel: 'Canal de YouTube de la iglesia', ytOpen: 'Se abre en YouTube', monthlyServe: 'Este mes', thisWeekServe: 'Esta semana', nextWeekServe: 'Próxima semana', today: 'Hoy', tomorrow: 'Mañana',
    },
  };

  // 개편(2026-12) 추가 문구
  Object.assign(T.ko, { weekplan: '주간 계획', monthplan: '월간 계획', offering: '헌금 안내', offerQr: '헌금 QR 코드', views: '{n}명 봤어요', readScripture: '본문 읽기', readRef: '{ref} 읽기', ytShort: '유튜브 채널', myName: '내 이름: {n}', myChange: '바꾸기', mySave: '「{n}」을(를) 내 이름으로 저장', myHint: '이름을 찾아 「내 이름으로 저장」을 누르면, 다음부터 내 봉사가 맨 위에 보여요.', saveFail: '저장하지 못했어요. 다시 눌러 주세요.', myBadge: '내 봉사', myNone: '이번 주에는 내 봉사가 없어요', moreN: '{n}개 더 보기', less: '접기', nc_offering: '헌금', nc_event: '행사', nc_serve: '봉사', nc_prayer: '기도', nc_welcome: '환영', nc_family: '경조사', nc_notice: '알림' });
  Object.assign(T.en, { weekplan: 'Weekly Plan', monthplan: 'Monthly Plan', offering: 'Offering Info', offerQr: 'Offering QR code', views: '{n} views', readScripture: 'Read passage', readRef: 'Read {ref}', ytShort: 'YouTube channel', myName: 'My name: {n}', myChange: 'Change', mySave: 'Save “{n}” as my name', myHint: 'Find your name and tap “Save as my name” to see your duties first.', saveFail: 'Could not save. Please tap again.', myBadge: 'Mine', myNone: 'No duty for you this week', moreN: 'Show {n} more', less: 'Show less', nc_offering: 'Offering', nc_event: 'Event', nc_serve: 'Serve', nc_prayer: 'Prayer', nc_welcome: 'Welcome', nc_family: 'Family', nc_notice: 'Notice' });
  Object.assign(T.es, { weekplan: 'Plan semanal', monthplan: 'Plan mensual', offering: 'Ofrenda', offerQr: 'Código QR de ofrenda', views: '{n} visitas', readScripture: 'Leer el pasaje', readRef: 'Leer {ref}', ytShort: 'Canal de YouTube', myName: 'Mi nombre: {n}', myChange: 'Cambiar', mySave: 'Guardar «{n}» como mi nombre', myHint: 'Busque su nombre y toque «Guardar» para ver primero su servicio.', saveFail: 'No se pudo guardar. Toque otra vez.', myBadge: 'Mío', myNone: 'Esta semana no tiene servicio', moreN: 'Ver {n} más', less: 'Ver menos', nc_offering: 'Ofrenda', nc_event: 'Evento', nc_serve: 'Servicio', nc_prayer: 'Oración', nc_welcome: 'Bienvenida', nc_family: 'Familia', nc_notice: 'Aviso' });
  Object.assign(T.ko, { bibleHomeT: '매일 성경도 홈 화면에', bibleHomeS: '교회 성경 읽기 앱이에요. 홈 화면에 두면 바로 열려요.', bibleHomeGo: '추가하기' });
  Object.assign(T.en, { bibleHomeT: 'Add Daily Bible to your home screen', bibleHomeS: 'Our church’s Bible reading app. Opens right from your home screen.', bibleHomeGo: 'Add' });
  Object.assign(T.es, { bibleHomeT: 'Agregue Biblia Diaria a su pantalla de inicio', bibleHomeS: 'La app de lectura bíblica de la iglesia. Se abre directo desde su pantalla.', bibleHomeGo: 'Agregar' });
  Object.assign(T.ko, { readingsMc: '이번 주 맥체인 성경읽기', mcNote: '1월 1일부터는 <b>맥체인 성경읽기</b>로 읽어요' });
  Object.assign(T.en, { readingsMc: 'This Week’s M’Cheyne Bible Reading', mcNote: 'From January 1 we read the <b>M’Cheyne Bible plan</b>' });
  Object.assign(T.es, { readingsMc: 'Lectura bíblica M’Cheyne de la semana', mcNote: 'Desde el 1 de enero leemos el <b>plan bíblico M’Cheyne</b>' });
  Object.assign(T.ko, { worship: '예배 안내', inDays: '{n}일 뒤', pastDay: '지난 일정', readProg: '읽을 곳', readMark: '읽음 표시', readOpen: '매일 성경에서 읽기', noReading: '이날은 읽을 곳이 없어요', events: '{n}건', hymnNo: '찬송', more: '+{n}' });
  Object.assign(T.en, { worship: 'Worship', inDays: 'In {n} days', pastDay: 'Past', readProg: 'Readings', readMark: 'Mark as read', readOpen: 'Read in Daily Bible', noReading: 'No reading for this day', events: '{n}', hymnNo: 'Hymn', more: '+{n}' });
  Object.assign(T.es, { worship: 'Culto', inDays: 'En {n} días', pastDay: 'Pasado', readProg: 'Lecturas', readMark: 'Marcar como leído', readOpen: 'Leer en Biblia Diaria', noReading: 'No hay lectura este día', events: '{n}', hymnNo: 'Himno', more: '+{n}' });

  // 중국어(간체): 코로나교회처럼 LANGS에 zh가 있는 교회에서만 고를 수 있다
  T.zh = {
    bulletin: '主日手机版教会消息', textSize: '字体大小', settings: '账号与设置', welcome: '欢迎！请选择语言和字体大小。', langLbl: '语言', screenLbl: '显示', myChurch: '我的教会', myChurchNote: '会记在此设备和已登录的账号中，只能在这里更改。', otherChurch: '查看其他教会的消息', otherNote: '只是浏览，您的教会不会改变。', backMine: '返回我的教会', visitingTpl: '正在浏览{c}的消息', mineSet: '已更新我的教会', done: '完成', sizeHint: '可在“账号与设置”中选择更大的字体。', ok: '知道了', prev: '上周', next: '下周', latest: '最新消息', thisWeek: '本主日', sermon: '主日话语', scripture: '经文', preacher: '讲道', hymns: '赞美', order: '查看完整聚会程序', memory: '本周背诵经文', present: '投到屏幕', presentTip: '投到屏幕 · 大堂投影画面（新窗口）', practice: '背诵练习', practiceHint: '点按被遮住的字即可查看。', news: '教会消息', schedule: '日程', serve: '服事安排', prayer: '代祷事项', original: '原版周报', openOriginal: '打开{lang}原版', rawText: '查看周报全文', findName: '查找我的名字', findPh: '按名字查找', share: '分享', qr: '二维码', qrTitle: '用手机相机扫描即可打开', close: '关闭', toTop: '回到顶部', copied: '链接已复制', updated: '最后更新', checked: '最后检查', none: '本周没有内容。', noBulletin: '本周的教会消息尚未发布，周六和主日会自动更新。', fallback: '还没有{lang}版教会消息，现以{other}显示。', demo: '这是示例画面，连接正式消息后会自动更换。', stale: '正在检查更新…', offline: '目前没有网络连接。', failed: '无法加载最新消息。', previous: '以下是之前的消息：{date}', savedAt: '（保存于 {time}）', missed: '无法加载{date}的消息。', savedTag: '之前的消息', loading: '加载中…', noName: '没有找到这个名字。', fromLang: '（{lang}）', sundayFmt: '{date} 主日', location: '地点', serviceTimes: '聚会时间', fellowship: '会后交通', memoryApp: '在背诵经文应用中打开', memoryNext: '预览下周背诵经文', memoryLast: '复习上周背诵经文', readings: '本周默想经文', readingsMc: '本周麦琴读经', mcNote: '从1月1日起按<b>麦琴读经计划</b>读经', planNote: '本周消息尚未发布，现显示<b>读经计划</b>（{range}）', review: '复习/默想', readHint: '点按章节可在<b>每日圣经</b>应用中阅读，点按圆圈标记已读', readBtn: '阅读', readerClose: '关闭 ✕', readerSource: '', readerFail: '无法加载经文。', readerTip: '', rcOpen: '点按阅读', rcClose: '收起', rcNext: '下一章', verses: '节', updatedReload: '已更新到最新版本', loadingShort: '加载中…', meetings: '定期聚会', installTitle: '添加到手机主屏幕', installSub: '像应用一样一键打开', installed: '已添加到主屏幕', iosTitle: '🍎 iPhone：添加到主屏幕', andTitle: '🤖 安卓：添加到主屏幕', inappTitle: '请先用 Safari/Chrome 打开', watchVideo: '观看主日话语视频', watchLive: '观看直播', playLive: '播放直播预览', ytChannel: '教会 YouTube 频道', ytOpen: '在 YouTube 打开', monthlyServe: '本月', thisWeekServe: '本周', nextWeekServe: '下周', today: '今天', tomorrow: '明天', weekplan: '周计划', monthplan: '月计划', offering: '奉献指南', offerQr: '奉献二维码', views: '{n}次浏览', readScripture: '阅读经文', readRef: '阅读{ref}', ytShort: 'YouTube 频道', myName: '我的名字：{n}', myChange: '更改', mySave: '将“{n}”保存为我的名字', myHint: '找到名字并保存后，会优先显示您的服事。', saveFail: '无法保存，请再试一次。', myBadge: '我的服事', myNone: '本周没有您的服事', moreN: '再显示{n}项', less: '收起', nc_offering: '奉献', nc_event: '活动', nc_serve: '服事', nc_prayer: '祷告', nc_welcome: '欢迎', nc_family: '婚丧喜庆', nc_notice: '通知', bibleHomeT: '把每日圣经也添加到主屏幕', bibleHomeS: '教会的读经应用，可从主屏幕直接打开。', bibleHomeGo: '添加', worship: '聚会指南', inDays: '{n}天后', pastDay: '已过', readProg: '阅读', readMark: '标记已读', readOpen: '在每日圣经中阅读', noReading: '这一天没有读经', events: '{n}项', hymnNo: '赞美诗', more: '+{n}',
    themeShort: { auto: '自动', light: '浅色', dark: '深色' }, themeN: { auto: '显示：自动', light: '显示：浅色', dark: '显示：深色' }, textSizeN: ['普通字体', '大字体', '特大字体'],
    nav: { weekplan: '本周', monthplan: '本月', offering: '奉献', sermon: '话语', memory: '背诵', readings: '默想', news: '消息', schedule: '日程', serve: '服事', prayer: '祷告' },
    iosSteps: ['点按 Safari 底部<b>地址栏左侧的图标</b> {menu}', '在菜单中点按<b>“共享”</b>', '向上滑动并点按<b>“添加到主屏幕”</b>', '点按右上角的<b>“添加”</b>即可完成！'],
    andSteps: ['点按 Chrome 右上角的<b>⋮（三个点）</b>', '点按<b>“添加到主屏幕”</b>或<b>“安装应用”</b>', '点按<b>“安装”</b>（或“添加”）即可完成！'],
    inappSteps: ['点按右上角（或底部）的<b>菜单</b>', '点按<b>“在浏览器中打开”</b>或<b>“在 Safari 中打开”</b>', '在打开的页面中再次点按此按钮'],
  };

  var ICONS = {
    bible: '<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 21H20v-3"/><path d="M12 7v6M9.5 9.5h5"/></svg>',
    music: '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.5-9.3C1 8 3.3 4.5 6.9 4.5c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.6 0 5.9 3.5 4.4 7.2C19.5 16.4 12 21 12 21z"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>',
    calendar: '<svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M16 2.5v4M8 2.5v4M3 10h18"/></svg>',
    hands: '<svg viewBox="0 0 24 24"><path d="M12 21c-3-2-8-5.5-8-10a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 4.5-5 8-8 10z"/><path d="M8.5 12.5h7M12 9v7"/></svg>',
    pray: '<svg viewBox="0 0 24 24"><path d="M12 3v7l-4 5v6M12 10l4 5v6"/><path d="M8 15l-3 2M16 15l3 2"/></svg>',
    file: '<svg viewBox="0 0 24 24"><path d="M14 3H6.5A2.5 2.5 0 0 0 4 5.5v13A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
    share: '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
    qr: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M2 5.5c3-1.5 7-1.5 10 1 3-2.5 7-2.5 10-1V19c-3-1.5-7-1.5-10 1-3-2.5-7-2.5-10-1z"/><path d="M12 6.5V20"/></svg>',
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8L6 18M18 6l1.8-1.8"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg>',
    auto: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M12 8v6M9 11l3 3 3-3M10.5 18.5h3"/></svg>',
    pageMenu: '<svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="6.5" height="6.5" rx="1.2"/><path d="M13 6h8M13 9.5h8M3 14.5h18M3 19h12"/></svg>',
    iosShare: '<svg viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M7 10H5.5v10.5h13V10H17"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    ext: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/></svg>',
  };

  var NAV = [
    ['sermon', 'sec-sermon', 'bible'], ['memory', 'sec-memory', 'heart'], ['readings', 'sec-readings', 'book'], ['news', 'sec-news', 'bell'],
    ['weekplan', 'sec-weekplan', 'calendar'], ['schedule', 'sec-schedule', 'calendar'], ['monthplan', 'sec-monthplan', 'calendar'], ['serve', 'sec-serve', 'hands'], ['prayer', 'sec-prayer', 'pray'], ['offering', 'sec-offering', 'heart'],
  ];

  /* ── 저장소 (실패해도 동작) ── */
  // 교회마다 저장 공간을 나눈다(LA는 예전 키 그대로). 언어·글씨·화면 모드는 교회와 상관없는 내 설정이라 공통.
  var SHARED_KEYS = /^bb_(lang|size|theme|hint|setup|updated|church|presentTip)$/;
  var CKEY = (CFG.CHURCH && CFG.CHURCH.key) || '';
  var isSF = !!(CFG.CHURCH && CFG.CHURCH.slug === 'sf');
  // 암송·본문 구절을 매일 성경 앱으로 잇는 교회(LA는 글자 그대로 둔다)
  var refLinks = isSF || CFG.REF_LINKS === true;
  function store(k, v) { try { if (CKEY && !SHARED_KEYS.test(k)) k = CKEY + k; if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);

  // 방문한 교회에 번역이 없어도 임시 표시 언어를 계정이나 복귀 주소에 저장하지 않는다.
  var preferredLang = pickLang();
  var state = {
    lang: displayLang(preferredLang),
    size: Number(params.get('size') || store('bb_size') || 1),
    weeks: [],
    week: params.get('week') || '',
    resp: null,
    demo: false,
    failed: false,
    checking: false,
    failedWeek: '',
    wanted: '',
    loadSeq: 0,
    practice: false,
    serveWeek: 'this',
    view: null,
    videos: null,
    videoChannel: '',
    videoSeq: 0,
    plan: null,
    mem: null,
    sample: null,
  };

  // 언어 기억: localStorage + 쿠키(1년) 두 곳에 저장. 하나가 지워져도 기억합니다.
  function displayLang(l) {
    if (l === 'zh' && LANGS.indexOf('zh') === -1 && LANGS.indexOf('en') !== -1) return 'en';   // 중국어가 없는 교회를 둘러볼 때
    return LANGS.indexOf(l) !== -1 ? l : (CFG.DEFAULT_LANG && CFG.DEFAULT_LANG !== 'auto' ? CFG.DEFAULT_LANG : LANGS[0]);
  }
  function saveLang(l) {
    preferredLang = l;
    store('bb_lang', l);
    try { document.cookie = 'bb_lang=' + l + '; max-age=31536000; path=/; SameSite=Lax'; } catch (e) {}
  }
  function savedLang() {
    var s = store('bb_lang');
    if (/^(ko|en|es|zh)$/.test(s)) return s;
    var m = (document.cookie || '').match(/(?:^|;\s*)bb_lang=(ko|en|es|zh)/);
    return m ? m[1] : null;
  }
  // 우선순위: ① 언어 링크(/ko/ /en/ /es/ 또는 ?lang=) → ② 내가 전에 고른 언어 → ③ 설정 → ④ 휴대폰 언어
  // 홈 화면 앱으로 열었는지 (아이폰은 홈 화면 앱의 저장 공간이 사파리와 따로라서 주소의 lang으로 첫 언어를 정함)
  function launchedFromHome() {
    return params.get('source') === 'home' || (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  function pickLang() {
    var p = params.get('lang');
    if (LANGS.indexOf(p) !== -1) {
      // 홈 화면 앱: 앱 안에서 고른 언어가 있으면 그것을 우선 (처음엔 추가할 때의 언어로 열림)
      var sv = launchedFromHome() ? savedLang() : null;
      if (sv) return sv;
      saveLang(p); return p;
    }
    var s = savedLang();
    if (s) { saveLang(s); return s; }
    // 기기 언어로 처음 방문해서 저장값이 없어도 미지원 언어를 복귀 링크에 이어 준다.
    if (/^(ko|en|es|zh)$/.test(p)) { saveLang(p); return p; }
    if (CFG.DEFAULT_LANG && CFG.DEFAULT_LANG !== 'auto') return CFG.DEFAULT_LANG;
    var n = (navigator.language || 'ko').slice(0, 2).toLowerCase();
    return LANGS.indexOf(n) !== -1 ? n : 'ko';
  }

  function t(key) { var v = T[state.lang][key]; return v == null ? T.ko[key] : v; }
  function fmt(s, o) { return String(s).replace(/\{(\w+)\}/g, function (_, k) { return o[k] == null ? '' : o[k]; }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ico(name) { return '<span class="ico" aria-hidden="true">' + (ICONS[name] || '') + '</span>'; }

  function formatSunday(iso, lang) {
    if (!iso) return '';
    var p = iso.split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    var loc = { ko: 'ko-KR', en: 'en-US', es: 'es-US', zh: 'zh-CN' }[lang];
    var opts = lang === 'ko' || lang === 'zh' ? { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }
      : { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' };
    var s = new Intl.DateTimeFormat(loc, opts).format(d);
    if (lang === 'es') s = s.charAt(0).toUpperCase() + s.slice(1);
    return fmt(T[lang].sundayFmt, { date: s });
  }
  function savedTime(ms, lang) {
    return new Intl.DateTimeFormat({ ko: 'ko-KR', en: 'en-US', es: 'es-US', zh: 'zh-CN' }[lang], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(ms));
  }
  /* ── 묵상 일정표 (data/reading-plan.json): 이번 주 소식지가 없을 때 사용 ── */
  function isoOf(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function thisSundayISO() {
    var la = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
    la.setDate(la.getDate() - la.getDay());
    return isoOf(la);
  }
  function loadPlan() {
    if (CFG.PLAN === false) return;   // 교회별 묵상 일정표가 없으면 LA 일정표를 쓰지 않는다
    fetch('data/reading-plan.json?t=' + Math.floor(Date.now() / 3600000)).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.plan) { state.plan = d.plan; render(); } }).catch(function () {});
  }
  // 주일 말씀 카드: 자연 사진(Unsplash License, docs/photo-credits.md). 주마다 다른 사진, 받은 뒤에만 보임
  var FOREST = ['1441974231531-c6227db76b6e', '1418065460487-3e41a6c84dc5', '1511497584788-876760111969', '1447752875215-b2761acb3c5d'];
  function setHeroPhoto(iso) {
    var el = $('heroPhoto'); if (!el) return;
    var n = iso ? Math.floor(Date.parse(String(iso).slice(0, 10) + 'T00:00:00Z') / 6048e5) : 0;
    var id = FOREST[((n % FOREST.length) + FOREST.length) % FOREST.length];
    if (isNaN(n) || el.getAttribute('data-id') === id) return;
    el.setAttribute('data-id', id);
    var u = 'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=1000&q=70', im = new Image();
    im.onload = function () { if (el.getAttribute('data-id') === id) { el.style.backgroundImage = 'url("' + u + '")'; el.classList.add('on'); } };
    im.src = u;
  }
  // 암송 말씀 배경: 직접 그린 그림(img/bg, 저작권 표시 필요 없음) 중 하나를 들어올 때마다 랜덤으로
  var BG = ['dawn', 'forest', 'sea', 'stars', 'field', 'hills', 'lake', 'dunes'];
  var bgPick = BG[Math.floor(Math.random() * BG.length)];
  function showPhoto() {
    var el = $('memPhoto'); if (!el || el.getAttribute('data-bg') === bgPick) return;
    el.setAttribute('data-bg', bgPick);
    el.style.backgroundImage = 'url("img/bg/' + bgPick + '.svg")';
    el.hidden = false;
  }
  // 성구암송 앱과 같은 데이터(memory/data.json)
  function loadMem() {
    if (CFG.MEMORY === false) return;
    fetch('memory/data.json?t=' + Math.floor(Date.now() / 3600000)).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.entries) { state.mem = d; render(); } }).catch(function () {});
  }
  // 성구암송에 다녀오면 누르던 자리로 돌아온다. 화면이 새로 열린 경우(사진·영상이 늦게 채워짐)에만 잠깐 자리를 맞추고, 손을 대면 멈춘다.
  var memReturn = null;
  try {
    var nav0 = performance.getEntriesByType('navigation')[0];
    if (/\/memory\/(index\.html)?([?#]|$)/.test(document.referrer) || (nav0 && nav0.type === 'back_forward')) {
      var spot = sessionStorage.getItem('bb_memSpot');
      if (spot !== null && isFinite(spot)) memReturn = { top: Number(spot), until: 0 };
    }
    sessionStorage.removeItem('bb_memSpot');
  } catch (e) {}
  function stopMemReturn() { memReturn = null; }
  ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, stopMemReturn, { passive: true }); });
  function keepMemSpot() {
    var a = $('memoryAppLink');
    if (!memReturn || !a.offsetParent) return;
    if (!memReturn.until) memReturn.until = Date.now() + 2500;
    if (Date.now() > memReturn.until) { memReturn = null; return; }
    var gap = a.getBoundingClientRect().top - memReturn.top;
    if (Math.abs(gap) > 2) window.scrollBy({ top: gap, behavior: 'instant' });
    clearTimeout(keepMemSpot.t); keepMemSpot.t = setTimeout(keepMemSpot, 150);
  }
  function memParts(iso, add) {
    if (!state.mem || !window.MemoryData || !iso) return null;
    return MemoryData.parts(MemoryData.entryFor(state.mem, MemoryData.addWeeks(MemoryData.sundayISO(iso), add), CFG.CHURCH && CFG.CHURCH.slug), state.lang);
  }
  var DAYS = { ko: ['일', '월', '화', '수', '목', '금', '토'], en: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'], es: ['DOM', 'LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB'], zh: ['日', '一', '二', '三', '四', '五', '六'] };
  // 보고 있는 것이 최신 소식지인데 그 소식지가 이번 주 것이 아니면 → 일정표의 이번 주 (일~토)
  function needsThisWeek(b) {
    if (!b && state.checking) return false;
    var viewingLatest = !b || !state.weeks.length || state.weeks[0] === state.week;
    return viewingLatest && !(b && b.date >= thisSundayISO());
  }
  function planWeek(b) {
    if (!state.plan || !window.BibleReader || !needsThisWeek(b)) return null;
    var sun = thisSundayISO();
    var L = langData().lang === 'ko' || langData().lang === 'es' ? langData().lang : (state.lang === 'ko' ? 'ko' : state.lang);
    var d0 = new Date(sun + 'T00:00:00'), items = [], found = 0;
    for (var i = 0; i < 7; i++) {
      var d = new Date(d0); d.setDate(d0.getDate() + i);
      var row = state.plan[isoOf(d)];
      if (row) found++;
      items.push(DAYS[state.lang][i] + ' | ' + (planText(row) || '—'));
    }
    if (!found) return null;
    var end = new Date(d0); end.setDate(d0.getDate() + 6);
    return { items: items, start: sun, range: (d0.getMonth() + 1) + '/' + d0.getDate() + ' ~ ' + (end.getMonth() + 1) + '/' + end.getDate() };
  }

  function planText(row) {
    return (row || []).map(function (it) {
      if (/복습|묵상/.test(it)) return t('review');
      var refs = BibleReader.parse(it);
      return refs.length ? refs.map(function (r) { return BibleReader.label(r, state.lang); }).join(', ') : it;
    }).join(', ');
  }

  /* ── 맥체인 성경읽기(CFG.MCHEYNE_FROM 부터): 그날부터는 주보나 일정표에 적힌 것 대신 맥체인을 보여 준다.
     그 전 날짜는 예전 그대로(주보 → 없으면 일정표). 매일 성경 앱과 날짜별 본문이 같다 ── */
  function mcOn(iso) { return !!(CFG.MCHEYNE_FROM && window.McheynePlan && window.BibleReader && iso >= CFG.MCHEYNE_FROM); }
  // → { items, start, full } 또는 맥체인 날이 하루도 없는 주면 null
  function mcheyneWeek(b, pw, own) {
    var start = pw ? pw.start : needsThisWeek(b) ? thisSundayISO() : b && b.date;
    if (!start || !CFG.MCHEYNE_FROM) return null;
    var dates = weekDates(start), n = dates.filter(mcOn).length;
    if (!n) return null;
    var old = pw ? pw.items : b && b.date === start ? own : [];
    return { start: start, full: n === 7, items: dates.map(function (d, i) {
      if (!mcOn(d) && old[i]) return old[i];
      var txt = mcOn(d) ? McheynePlan.itemsOn(d).map(function (r) { return BibleReader.label(r, state.lang); }).join(', ') : planText(state.plan && state.plan[d]);
      return DAYS[state.lang][new Date(d + 'T00:00').getDay()] + ' | ' + (txt || '—');
    }) };
  }

  function upcomingSundayISO() {
    var now = new Date();
    var la = new Date(now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
    la.setDate(la.getDate() + ((7 - la.getDay()) % 7));
    return la.getFullYear() + '-' + String(la.getMonth() + 1).padStart(2, '0') + '-' + String(la.getDate()).padStart(2, '0');
  }

  // 가장 최근에 지난 주일(오늘이 주일이면 오늘), LA 날짜
  function lastSundayISO() {
    var p = upcomingSundayISO().split('-'), d = new Date(Date.UTC(+p[0], p[1] - 1, +p[2]));
    var la = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
    if (la.getDay()) d.setUTCDate(d.getUTCDate() - 7);
    return d.toISOString().slice(0, 10);
  }

  /* ── 데이터 불러오기 ── */
  var SLOW_MS = 10000; // 이 시간 안에 답이 없으면 실패로 보고 저장본을 보여 줍니다. 늦게 온 답은 그대로 반영합니다.
  var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  function isBulletinData(d) {
    return !!d && Array.isArray(d.weeks) && (d.bulletin === null || (typeof d.bulletin === 'object' && DATE_RE.test(d.bulletin.date)));
  }
  // 항상 새 소식을 먼저 받아 옵니다. 저장본은 받지 못했을 때만 씁니다. 겹친 요청은 마지막 것만 반영합니다.
  /* 방문자 수: 이 기기에서 이미 센 주(최근 12주)를 서버에 알려 한 기기는 한 주에 한 번만 셉니다 */
  function counted() { try { var a = JSON.parse(store('bb_counted') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function markCounted(w) { var a = counted(); if (a.indexOf(w) === -1) { a.push(w); store('bb_counted', JSON.stringify(a.slice(-12))); } }

  function load(week) {
    week = week || '';
    var cacheKey = 'bb_cache_' + (week || 'latest');
    var seq = ++state.loadSeq;
    state.checking = true;
    state.wanted = week;
    if (!state.resp) document.body.classList.add('loading');
    render();
    function fail() {
      if (seq !== state.loadSeq) return;
      state.checking = false;
      state.failed = true;
      state.failedWeek = week;
      var saved = null;
      try { saved = JSON.parse(store(cacheKey)); } catch (e) {}
      if (isBulletinData(saved) && saved.bulletin) apply(saved);
      else if (!state.resp) apply({ weeks: [], bulletin: null }); // 저장본이 없으면 보던 화면을 그대로 둡니다
      else { document.body.classList.remove('loading'); render(); }
    }
    var req;
    if (CFG.API_URL) {
      req = fetch(CFG.API_URL + (CFG.API_URL.indexOf('?') === -1 ? '?' : '&') + (week ? 'week=' + encodeURIComponent(week) + '&' : '') + 'hit=1&seen=' + encodeURIComponent(counted().join(',')) + '&t=' + Date.now(), { redirect: 'follow', cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    } else if (CFG.DATA_URL) {
      // 저장소에 있는 주보 파일(GitHub Actions가 교회 드라이브에서 만들어 둠). 예시 화면이 아니다.
      req = fetch(CFG.DATA_URL + '?t=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (all) {
          var wk = week && all.bulletins[week] ? week : all.weeks[0];
          return { church: all.church, weeks: all.weeks, lastUpdated: all.lastUpdated, bulletin: (wk && all.bulletins[wk]) || null };
        });
    } else {
      state.demo = true;
      req = (state.sample ? Promise.resolve(state.sample) : fetch(CFG.SAMPLE_URL || 'sample-data.json').then(function (r) { return r.json(); }))
        .then(function (all) {
          state.sample = all;
          var wk = week && all.bulletins[week] ? week : all.weeks[0];
          return { church: all.church, weeks: all.weeks, lastUpdated: all.lastUpdated, lastChecked: all.lastChecked, bulletin: all.bulletins[wk] };
        });
    }
    var timer = setTimeout(fail, SLOW_MS);
    return req.then(function (data) {
      clearTimeout(timer);
      if (seq !== state.loadSeq) return;
      if (!isBulletinData(data)) return fail();
      state.checking = false;
      state.failed = false;
      data.savedAt = Date.now();
      if (data.bulletin && typeof data.views === 'number') markCounted(data.bulletin.date);
      apply(data);
      // 서버는 없는 주를 물으면 최신 주를 줍니다. 다른 주를 그 주의 저장본으로 남기지 않습니다.
      if (!week || (data.bulletin && data.bulletin.date === week)) store(cacheKey, JSON.stringify(data));
    }).catch(function () {
      clearTimeout(timer);
      fail();
    });
  }

  function apply(data) {
    state.resp = data;
    state.weeks = data.weeks || [];
    if (data.bulletin) state.week = data.bulletin.date;
    state.view = buildView(data);
    document.body.classList.remove('loading');
    render();
  }

  /* ── 언어별 데이터 만들기 ──
   * 1) LA 중앙교회 주보 양식이면 원문(raw)을 이 페이지에서 직접 분석 (lacc-parser.js)
   * 2) apiVersion >= 2 이면 시트에 사람이 직접 입력한 값이 우선
   * 3) 양식이 아니면 시트(Apps Script)가 보낸 값 그대로 사용 */
  function buildView(data) {
    var b = data && data.bulletin;
    if (!b) return null;
    var parsed = window.LACCParser && CFG.PARSER !== 'generic' ? window.LACCParser.fromBulletin(b) : null;
    var manual = (data.apiVersion || 0) >= 2;
    var view = {};
    LANGS.forEach(function (l) {
      var base = parsed ? parsed[l] || null : b[l] || null;
      if (parsed && manual && b[l]) {
        base = base ? Object.assign({}, base) : {};
        Object.keys(b[l]).forEach(function (k) { if (has(b[l][k]) && k !== 'raw') base[k] = b[l][k]; });
      }
      // 샌프란시스코: 시트가 못 읽은 암송(지난주 빠짐, 11:28-30이 11:2-830으로 깨짐)을 원문(raw)으로 다시 읽어 채운다. 사람이 시트에 직접 쓴 값(manual)이 있으면 그대로 둔다.
      if (isSF && !manual && window.SfMemory && b[l] && b[l].raw) {
        try {
          var fix = window.SfMemory.parse(b[l].raw)[l] || {};
          if (Object.keys(fix).length) { base = Object.assign({}, base || {}); Object.keys(fix).forEach(function (k) { if (has(fix[k])) base[k] = fix[k]; }); }
        } catch (e) {}
      }
      // SF 일정명이나 빈칸 표시가 다른 언어의 실제 설교 제목을 가리지 않게 한다.
      if (isSF && base && isSermonLabel(base.sermonTitle)) {
        base = Object.assign({}, base, { sermonTitle: '' });
      }
      view[l] = base;
    });
    view.date = b.date;
    return view;
  }
  function langData() {
    var v = state.view;
    if (!v) return { data: null, lang: state.lang, fallback: false };
    if (v[state.lang]) return { data: v[state.lang], lang: state.lang, fallback: false };
    var order = state.lang === 'ko' ? ['ko', 'es', 'en', 'zh'] : state.lang === 'es' ? ['es', 'en', 'ko', 'zh'] : ['en', 'ko', 'es', 'zh'];
    for (var i = 0; i < order.length; i++) if (v[order[i]]) return { data: v[order[i]], lang: order[i], fallback: true };
    return { data: null, lang: state.lang, fallback: false };
  }
  function field(key) {
    var v = state.view;
    var ld = langData();
    var val = ld.data && ld.data[key];
    if (has(val)) return { v: val, from: ld.fallback ? ld.lang : null };
    if (!v || ld.fallback) return { v: Array.isArray(val) ? [] : '', from: null };
    for (var i = 0; i < LANGS.length; i++) {
      var o = v[LANGS[i]];
      if (o && has(o[key])) return { v: o[key], from: LANGS[i] };
    }
    return { v: Array.isArray(val) ? [] : '', from: null };
  }
  // 구절 표기: 매일 성경 앱의 그 장·절로 가는 링크(새 탭이라 이 앱은 그대로 남는다). LA는 글자 그대로. sameLang(암송 칸): 교회소식 언어의 번역으로 연다
  function refLink(ref, sameLang) {
    var txt = esc(nbh(ref));
    if (!refLinks || !window.BibleReader) return txt;
    var refs = window.BibleReader.parse(String(ref));
    return refs.length ? '<a class="ref-link" href="' + esc(window.BibleReader.appUrl(refs, state.lang, sameLang)) + '" target="_blank" rel="noopener">' + txt + '</a>' : txt;
  }
  function has(v) { return Array.isArray(v) ? v.length > 0 : !!(v && String(v).trim()); }
  function fromTag(from) { return from && from !== state.lang ? ' <small class="from">' + esc(fmt(t('fromLang'), { lang: LANG_NAME[from] })) + '</small>' : ''; }
  // 성경 구절의 '-' 에서 줄이 끊기지 않도록 (5:16-18)
  function nbh(s) { return String(s || '').replace(/(\d)\s*[-–]\s*(\d)/g, '$1\u2011$2'); }
  function split(s) { return String(s).split(/\s*\|\s*/); }

  /* ── 화면 그리기 ── */
  /* ── 화면 모드: 자동(휴대폰 설정 따름) → 밝게 → 어둡게 ── */
  // 기본은 「밝게」. 설정에서 「자동」이나 「어둡게」를 고르면 그 선택을 기억
  function themeMode() { var m = store('bb_theme') || ((document.cookie.match(/(?:^|;\s*)bb_theme=(light|dark|auto)/) || [])[1]); return m === 'dark' || m === 'auto' ? m : 'light'; }
  function applyTheme(m) {
    if (m === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', m);
    var dark = m === 'dark' || (m === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', dark ? '#17130F' : '#F9F5EF');
    $('themeIco').innerHTML = ICONS[m === 'light' ? 'sun' : m === 'dark' ? 'moon' : 'auto'];
    $('themeLabel').textContent = T[state.lang].themeN[m];
    $('themeBtn').setAttribute('title', T[state.lang].themeN[m]);
    $('themeBtn').setAttribute('aria-label', T[state.lang].themeN[m]);
  }

  /* ── 아래 메뉴: 지금 보고 있는 칸 표시 ── */
  var activeSec = 'sec-sermon', secObserver = null;
  function observeSections(items) {
    if (!('IntersectionObserver' in window)) return;
    if (secObserver) secObserver.disconnect();
    secObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        activeSec = en.target.id;
        document.querySelectorAll('#bottomnav a').forEach(function (a) {
          if (a.getAttribute('data-sec') === activeSec) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    items.forEach(function (n) { secObserver.observe($(n[1])); });
  }

  /* ── 유튜브: 그 주일의 설교 영상 찾기 (videos.json은 GitHub Actions가 자동 갱신) ── */
  var YT_CHANNEL = CFG.CHURCH && CFG.CHURCH.key ? (CFG.YT_CHANNEL || '') : (CFG.YT_CHANNEL || 'https://www.youtube.com/@jbchlacentral');
  function loadVideos() {
    var vurl = CFG.CHURCH && CFG.CHURCH.key ? CFG.VIDEOS_URL : (CFG.VIDEOS_URL || 'videos.json');
    if (!vurl) return;
    var seq = ++state.videoSeq;
    fetch(vurl + '?t=' + Math.floor(Date.now() / 600000)).then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (d) {
        if (seq !== state.videoSeq) return;
        var valid = d && Array.isArray(d.videos) && d.videos.every(function (v) { return v && typeof v === 'object'; });
        if (valid) state.videos = d.videos;
        state.videoChannel = valid ? d.channel : '';
        render();
      });
  }
  function isSermonLabel(value) {
    return /^(없음|none|주일\s*말씀|sunday\s+sermon)$/i.test(String(value || '').trim());
  }
  // 영상 링크의 3일 범위·유사도 판정은 제목 근거로 쓰지 않는다.
  function sfServiceTitle(b) {
    if (!b || !isSF || !YT_CHANNEL || state.videoChannel !== YT_CHANNEL || !state.videos) return '';
    var sunday = new Date(b.date + 'T00:00:00Z');
    if (sunday.getUTCDay() !== 0 || sunday.toISOString().slice(0, 10) !== b.date) return '';
    var candidate = null, title = '';
    for (var i = 0; i < state.videos.length; i++) {
      var video = state.videos[i];
      if (typeof video.title !== 'string') continue;
      var match = /^\[Sunday Service\]\s+\((\d{1,2})\/(\d{1,2})\)(?:\s+(.+))?$/i.exec(video.title.trim());
      if (!match || +match[1] !== sunday.getUTCMonth() + 1 || +match[2] !== sunday.getUTCDate()) continue;
      if (candidate) return ''; // 같은 주일이 여러 건이면 선택하지 않음
      candidate = video;
      title = (match[3] || '').trim();
    }
    if (!candidate || candidate.approx || !title || isSermonLabel(title) || /^(주일\s*예배|sunday\s+service)$/i.test(title)) return '';
    if (typeof candidate.id !== 'string' || !/^[\w-]{11}$/.test(candidate.id)) return '';
    // 피드의 정확한 게시 시각으로 연도와 현지 날짜까지 교차 확인한다.
    if (typeof candidate.published !== 'string' || !/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(candidate.published)) return '';
    var published = new Date(candidate.published);
    if (isNaN(published.getTime())) return '';
    // Date는 존재하지 않는 2월 29일 등을 다음 달로 자동 보정한다.
    var day = candidate.published.slice(0, 10);
    if (new Date(day + 'T00:00:00Z').toISOString().slice(0, 10) !== day) return '';
    return published.toLocaleDateString('sv-SE', { timeZone: 'America/Los_Angeles' }) === b.date ? title : '';
  }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
  function findVideo(b) {
    if (!b || !state.videos) return null;
    var start = Date.parse(b.date + 'T00:00:00Z'), end = start + 3 * 86400000;  // 주일 ~ 화요일 사이에 올라온 영상
    var v = state.view || {};
    var titles = LANGS.map(function (l) { return v[l] && norm(v[l].sermonTitle); }).filter(function (x) { return x && x.length > 2; });
    var preacher = norm((v.es || v.en || v.ko || v.zh || {}).preacher || '').replace(/^p\.\s*/, '');
    var last = preacher.split(' ').pop();
    var best = null, bestScore = 0;
    state.videos.forEach(function (vd) {
      var t = Date.parse(vd.published);
      if (typeof vd.title !== 'string' || typeof vd.id !== 'string' || !(t >= start && t < end)) return;
      var nt = norm(vd.title), score = 0;
      titles.forEach(function (x) { if (nt.indexOf(x) !== -1) score += 3; });
      if (last && last.length > 1 && nt.indexOf(last) !== -1) score += 2;
      if (/ - (p|pr|pastor|rev)\.? /.test(nt + ' ')) score += 1;
      // 주보에 설교 제목이 없어도(샌프란시스코) 영상 제목의 주일 날짜나 「주일말씀」 표시로 찾는다
      var md = /^\[[^\]]*?(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\]|^\[sunday (?:service|sermon)\]\s*\((\d{1,2})\/(\d{1,2})\)/.exec(nt);
      if (md) {
        if (+(md[1] || md[3]) !== +b.date.slice(5, 7) || +(md[2] || md[4]) !== +b.date.slice(8)) return;   // 다른 날짜의 영상
        // 주일에 열린 강연회·집회는 날짜만으로 고르지 않는다(설교 제목이 맞으면 위에서 이미 점수를 받는다)
        if (!/강연회|집회|수련회|seminar|布道会|培灵会|retreat|retiro|fellowship|교제/.test(vd.title.normalize('NFC').toLowerCase())) score += 2;
      } else if (/주일\s*말씀/.test(vd.title.normalize('NFC'))) score += 2;
      if (score >= 2 && /[가-힣]/.test(vd.title.normalize('NFC')) === (state.lang === 'ko')) score += .5;   // 두 언어로 올라오면 보는 언어 쪽
      if (score >= 2 && score > bestScore) { best = vd; bestScore = score; }
    });
    return best;
  }
  // 파일 관리용 표시([12/20/2026], (12/20), 밑줄)는 빼고 사람이 읽는 제목만
  function videoTitle(s) {
    return String(s || '').replace(/^\s*\[[^\]]*\]\s*/, '').replace(/^\(\d{1,2}\/\d{1,2}\)\s*/, '').replace(/_/g, ' · ').replace(/\s+/g, ' ').trim() || String(s || '');
  }
  var disposeLive, liveKey;
  /* 영상 칸은 하나만: 그 주 설교 영상을 크게, 아래에 제목과 채널 링크.
     설교 영상이 아직 없으면 채널 링크만 보이고, 생방송이 확인되면 같은 자리에 방송 화면이 나온다. */
  /* 설교 영상이 있으면 영상 그림(제목·본문·설교자가 적혀 있다)이 말씀 글을 대신한다.
     그림으로 할 수 없는 것(본문 읽기·장소·채널)만 영상 아래에 둔다. 영상 칸은 옮기지 않는다(재생이 끊긴다). */
  function placeCard(covered) {
    var card = $('sec-sermon'), video = $('videoBlock');
    if (card.classList.contains('covered') === covered) return;
    card.classList.toggle('covered', covered);
    var focused = card.contains(document.activeElement) ? document.activeElement : null;
    var parts = [$('sermonTitle'), document.querySelector('.sermon-meta'), $('heroActs')];
    if (covered) video.after(parts[0], parts[2], parts[1]);
    else video.before(parts[0], parts[1], parts[2]);
    if (focused && document.activeElement !== focused) focused.focus({ preventScroll: true });
  }
  // 영상 그림에 이 제목이 적혀 있는가. 그림 속 글은 읽을 수 없어 교회별 그림 양식(COVER_LANGS)으로 판단하고, 모르면 제목을 보여 준다.
  function titleOnCover(vd, title, lang) {
    if ((CFG.COVER_LANGS || []).indexOf(lang) === -1) return false;
    var nt = norm(vd.title), v = state.view || {};
    if (CFG.COVER_BY_TITLE) return nt.indexOf(norm(title)) !== -1;
    // 설교자 이름만 맞은 영상일 수 있으므로, 주보의 어느 언어 제목과도 겹치는 낱말이 없으면 제목을 남긴다
    var words = LANGS.map(function (l) { return norm(v[l] && v[l].sermonTitle); }).join(' ').split(/[^\p{L}\p{N}]+/u).filter(function (w) { return w.length > 3; });
    return !words.length || words.some(function (w) { return nt.indexOf(w) !== -1; });
  }
  function renderVideo(b) {
    var el = $('videoBlock');
    var vd = state.videoChannel === YT_CHANNEL ? findVideo(b) : null;
    // 최신 주보의 미리보기는 녹화본과 독립적이다. 데이터 갱신만으로 재생을 끊지 않는다.
    var latest = !!(YT_CHANNEL && b && (state.weeks[0] === b.date || b.date === thisSundayISO()));
    var key = latest || vd ? b.date + ':' + state.lang + ':' + latest : '';
    if (key !== liveKey) {
      if (disposeLive) disposeLive();
      disposeLive = null;
      liveKey = key;
      el.innerHTML = '';
      if (key) {
        var live = esc(YT_CHANNEL + '/live');
        el.innerHTML = '<div class="yt-live"><div class="yt-screen">' +
          '<a class="yt-cover" target="_blank" rel="noopener"><img alt="" decoding="async"><span class="yt-play">' + ICONS.play + '</span></a>' +
          '<div class="yt-slot" hidden></div></div>' +
          '<button type="button" hidden>' + esc(t('playLive')) + '</button>' +
          '<a class="yt-external" href="' + live + '" target="_blank" rel="noopener" hidden>' + esc(t('watchLive')) + ' · YouTube ↗</a>' +
          '<div class="yt-foot"><a class="yt-watch" target="_blank" rel="noopener"><b>' + esc(t('watchVideo')) + ' ↗</b><span class="yt-title"></span></a>' +
          '<a class="yt-channel" href="' + esc(YT_CHANNEL) + '" target="_blank" rel="noopener">' + ICONS.play + '<span>' + esc(t('ytChannel')) + ' ↗</span></a></div></div>';
      }
    }
    var box = el.firstChild;
    if (!box) { placeCard(false); return null; }
    var cover = box.querySelector('.yt-cover'), img = cover.querySelector('img'), watch = box.querySelector('.yt-watch');
    box.classList.toggle('no-video', !vd);
    var href = vd ? 'https://www.youtube.com/watch?v=' + encodeURIComponent(vd.id) : YT_CHANNEL + '/live';
    if (cover.getAttribute('href') !== href) {
      cover.href = watch.href = href;
      cover.setAttribute('aria-label', (vd ? t('watchVideo') + ': ' + videoTitle(vd.title) : t('watchLive')) + ' · ' + t('ytOpen'));
      box.querySelector('.yt-title').textContent = vd ? videoTitle(vd.title) : '';
      if (vd) {
        var thumb = 'https://i.ytimg.com/vi/' + encodeURIComponent(vd.id) + '/';
        // 큰 그림이 없는 영상은 유튜브가 120px 빈 그림을 준다 → 늘 있는 작은 그림으로
        // 그림을 못 받으면(오프라인·지운 영상) 제목이 사라지지 않게 말씀 카드로 되돌린다
        img.onerror = function () {
          if (!img.isConnected) return;   // 이미 다른 주보로 넘어간 뒤 늦게 온 결과
          if (img.src.indexOf('hq720') !== -1) { img.src = thumb + 'hqdefault.jpg'; return; }
          img.removeAttribute('src');
          placeCard(false);
        };
        img.onload = function () { if (img.naturalWidth <= 120) img.onerror(); };
        img.src = thumb + 'hq720.jpg';
      } else img.removeAttribute('src');
    }
    if (latest && !disposeLive && window.mountLivePreview) disposeLive = window.mountLivePreview(box, CFG, YT_CHANNEL, state.lang, t('playLive'));
    placeCard(!!vd && img.hasAttribute('src'));
    return vd;
  }

  function renderStatic() {
    var L = state.lang;
    applyTheme(themeMode());
    document.documentElement.lang = L === 'zh' ? 'zh-CN' : L;
    var church = CFG.CHURCH_NAME || (state.resp && state.resp.church) || {};
    var cname = church[L] || church.ko || '';
    document.title = cname;
    // 홈 화면 바로가기 이름은 언어와 상관없이 영어(churches.js의 APP_NAME). 매니페스트는 그 언어로 열리도록 언어별 파일을 쓴다.
    var dslug = (CFG.CHURCH && CFG.CHURCH.defaultSlug) || 'lacc';
    var cslug = dslug === 'lacc' ? '' : dslug;
    var dch = (window.ChurchRegistry && window.ChurchRegistry.CHURCHES[dslug]) || {};
    // 매니페스트가 준비된 언어(그 교회의 LANGS)만 쓰고, 없으면 영어
    var instLang = (dch.LANGS || ['ko', 'en', 'es']).indexOf(preferredLang) !== -1 ? preferredLang : 'en';
    var appName = dch.APP_NAME || 'LA Central';
    var mf = document.querySelector('link[rel="manifest"]');
    var mfHref = cslug ? 'manifest.' + cslug + '.' + instLang + '.webmanifest' : (instLang === 'ko' ? 'manifest.webmanifest' : 'manifest.' + instLang + '.webmanifest');
    if (mf && mf.getAttribute('href') !== mfHref) mf.setAttribute('href', mfHref);
    var suffix = cslug ? '-' + cslug : '';
    var ti = document.querySelector('link[rel="apple-touch-icon"]'); if (ti) ti.setAttribute('href', 'apple-touch-icon' + suffix + '.png');
    document.querySelectorAll('link[rel="icon"]').forEach(function (ic) { ic.setAttribute('href', ic.getAttribute('sizes') === '32x32' ? 'favicon' + suffix + '-32.png' : 'icon' + suffix + '-192.png'); });
    var at = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (at) at.setAttribute('content', appName);
    document.querySelectorAll('[data-church]').forEach(function (el) { el.textContent = cname; });
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-ico]').forEach(function (el) { el.innerHTML = ICONS[el.getAttribute('data-ico')] || ''; el.setAttribute('aria-hidden', 'true'); });
    document.querySelectorAll('#langSeg button').forEach(function (b) { var bl = b.getAttribute('data-lang'); b.hidden = LANGS.indexOf(bl) === -1; b.setAttribute('aria-pressed', String(bl === L)); });
    $('serveSearch').placeholder = t('findPh');
    $('sizeSeg').setAttribute('aria-label', T[L].textSize);
    $('sizeSeg').setAttribute('title', T[L].textSize);
    document.querySelectorAll('#sizeSeg button').forEach(function (bt) {
      var n = Number(bt.getAttribute('data-size'));
      bt.setAttribute('aria-pressed', String(n === state.size));
      bt.setAttribute('aria-label', T[L].textSizeN[n - 1]);
      bt.querySelector('.g').textContent = L === 'ko' ? '가' : 'A';
    });
    $('sizeHintText').textContent = T[L].sizeHint;
    $('presentBtn').title = T[L].presentTip; $('presentBtn').setAttribute('aria-label', T[L].presentTip); $('presentBubble').textContent = T[L].present;
    $('setLabel').textContent = T[L].settings;
    if ($('setDialog').open) renderSettings();
    document.documentElement.setAttribute('data-size', String(state.size));
  }

  function render() {
    renderStatic();
    renderVisitBanner();
    var L = state.lang;
    var b = state.resp && state.resp.bulletin;
    var ld = langData();

    // 주차
    $('weekDate').textContent = b ? formatSunday(b.date, L) : '—';
    var idx = state.weeks.indexOf(state.week);
    $('prevWeek').disabled = idx === -1 || idx >= state.weeks.length - 1;
    $('nextWeek').disabled = idx <= 0;
    setHeroPhoto(b && b.date);
    var vc = state.resp && b && state.resp.bulletin === b && !state.failed ? state.resp.views : null;
    $('weekViews').hidden = typeof vc !== 'number' || vc < 1;
    if (typeof vc === 'number') $('weekViews').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>' + esc(fmt(t('views'), { n: vc.toLocaleString() }));
    $('weekTag').textContent = b ? (state.failed ? t('savedTag') : b.date === upcomingSundayISO() ? t('thisWeek') : idx === 0 ? t('latest') : '') : '';

    // 알림
    var notes = [];
    if (state.demo) notes.push(t('demo'));
    if (state.checking) notes.push(t('stale'));
    if (state.failed) {
      var failNote = [t(navigator.onLine === false ? 'offline' : 'failed')];
      if (!state.checking && DATE_RE.test(state.failedWeek) && (!b || b.date !== state.failedWeek)) failNote.push(fmt(t('missed'), { date: formatSunday(state.failedWeek, L) }));
      if (b) failNote.push(fmt(t('previous'), { date: formatSunday(b.date, L) }) + (state.resp.savedAt ? ' ' + fmt(t('savedAt'), { time: savedTime(state.resp.savedAt, L) }) : ''));
      notes.push(failNote.join(' '));
    }
    if (!b && !state.checking && !state.failed) notes.push(t('noBulletin'));
    // 지난 주일 것까지만 올라와 있으면(코로나) 이번 주 것이 아직 없다고 알린다
    if (CFG.DATA_URL && b && idx === 0 && !state.checking && !state.failed && b.date < lastSundayISO()) notes.push(t('noBulletin'));
    if (ld.fallback) notes.push(fmt(t('fallback'), { lang: LANG_NAME[L], other: LANG_NAME[ld.lang] }));
    $('notice').hidden = !notes.length;
    $('notice').innerHTML = notes.map(esc).join('<br>');

    // 주일 말씀
    var title = field('sermonTitle'), scr = field('scripture'), pre = field('preacher'), scrText = field('scriptureText');
    if (!has(title.v)) title.v = sfServiceTitle(b);
    var titleEl = $('sermonTitle');
    titleEl.hidden = isSF && !has(title.v);
    titleEl.innerHTML = has(title.v) ? esc(title.v) + fromTag(title.from) : (b && !isSF ? '<span class="empty">' + esc(t('none')) + '</span>' : '');
    $('scripture').innerHTML = esc(nbh(scr.v)) + fromTag(scr.from);
    $('scriptureRow').hidden = !has(scr.v);
    var sRefs = has(scr.v) && window.BibleReader ? BibleReader.parse(String(scr.v)) : [];
    $('heroActs').hidden = !sRefs.length;
    if (sRefs.length) $('readScripture').href = BibleReader.appUrl(sRefs, state.lang);
    $('readScripture').lastElementChild.removeAttribute('data-i18n');   // 저장된 예전 화면 파일이면 글자 크기를 바꿀 때 덮어쓴다
    $('readScripture').lastElementChild.innerHTML = '<span class="read-l">' + esc(t('readScripture')) + '</span><span class="read-ref">' + esc(fmt(t('readRef'), { ref: nbh(scr.v) })) + '</span>';
    $('sec-sermon').classList.toggle('has-ref', !!sRefs.length);
    $('preacher').innerHTML = esc(pre.v) + fromTag(pre.from);
    $('preacherRow').hidden = !has(pre.v);
    var loc = field('sermonLocation'), fel = field('fellowship'), tm = field('serviceTimes');
    $('sermonLocation').innerHTML = esc(loc.v) + fromTag(loc.from);
    $('locationRow').hidden = !has(loc.v);
    $('fellowship').innerHTML = esc(fel.v) + fromTag(fel.from);
    $('fellowshipRow').hidden = !has(fel.v);
    $('timesBlock').hidden = !has(tm.v);
    $('sec-worship').hidden = !has(tm.v) && !has(fel.v) && !has(field('hymns').v) && !has(field('worshipOrder').v);
    $('serviceTimes').innerHTML = (tm.v || []).map(function (x) {
      var p = String(x).split(/\s+:\s+/);
      var tv = p.slice(1).join(' : ').replace(/\s*(AM|PM)$/i, ' $1');
      return '<li><span class="t-v">' + esc(tv || p[0]) + '</span><span class="t-k">' + esc(tv ? p[0] : '') + '</span></li>';
    }).join('');
    var vd = renderVideo(b);
    $('sec-sermon').classList.toggle('title-on-cover', !has(title.v) || !!vd && titleOnCover(vd, title.v, title.from || L));
    if (YT_CHANNEL && $('heroChannel')) { $('heroChannel').href = YT_CHANNEL; $('heroChannel').hidden = false; }
    $('scriptureText').hidden = !has(scrText.v);

    $('scriptureText').textContent = scrText.v || '';

    var hy = field('hymns');
    $('hymnsBlock').hidden = !has(hy.v);
    $('hymns').innerHTML = (hy.v || []).map(function (h) {
      var m = String(h).match(/^(?:새\s*)?(?:찬송가?|찬양|hymn(?:al)?|himnario|himno|no\.?|#)?\s*(?:no\.?|#)?\s*(\d{1,4})\s*(장|번)?\s*[.:\-–]?\s*(.*)$/i);
      if (m) {
        var num = L === 'ko' || m[2] ? m[1] + (m[2] || '장') : '#' + m[1];
        return '<li><span class="hymn-num"><small>' + esc(t('hymnNo')) + '</small>' + esc(num) + '</span><span class="hymn-t">' + esc(m[3] || '') + '</span></li>';
      }
      return '<li><span>' + esc(h) + '</span></li>';
    }).join('');

    var ord = field('worshipOrder');
    $('orderBlock').hidden = !has(ord.v);
    $('order').innerHTML = (ord.v || []).map(function (line) {
      var p = split(line);
      return '<li><span class="o-k">' + esc(p[0]) + '</span><span>' + esc(p.length > 2 ? p.slice(1, -1).join(' · ') : (p[1] || '')) + '</span><span class="o-who">' + esc(p.length > 2 ? p[p.length - 1] : '') + '</span></li>';
    }).join('');

    // 암송
    var mt = field('memoryVerseText'), mr = field('memoryVerseRef');
    // 주보에 암송 구절이 없으면 성구암송 앱과 같은 데이터로 채운다 (주보에 있으면 주보가 우선)
    var wk = b && b.date, mcur = memParts(wk, 0);
    if (mcur && !has(mt.v)) { mt = { v: mcur.text, from: null }; if (!has(mr.v)) mr = { v: mcur.ref, from: null }; }
    state.memText = mt.v || '';
    $('memoryAppLink').hidden = !mcur;
    // 성구암송 앱에 일정이 있는 교회는 연습을 앱에서 한다. 말씀에는 링크를 걸지 않고 아래 앱 단추로만 이동한다
    var hasMemApp = CFG.MEMORY !== false;
    var memRef = function (ref) { return hasMemApp ? esc(nbh(ref)) : refLink(ref, true); };
    // 성구암송에서 보던 교회·주로 돌아올 수 있게 함께 적어 보낸다
    if (wk) $('memoryAppLink').href = 'memory/?church=' + ((CFG.CHURCH && CFG.CHURCH.slug) || 'lacc') + (state.week && state.weeks[0] !== state.week ? '&week=' + encodeURIComponent(state.week) : '') + '#' + MemoryData.sundayISO(wk);
    var showMem = has(mt.v) || has(mr.v);
    if (mcur && showMem && memReturn) setTimeout(keepMemSpot, 0);
    if (showMem) showPhoto(wk); 
    $('sec-memory').hidden = !showMem;
    renderVerse(mt.v || '');
    $('memoryRef').innerHTML = has(mr.v) ? '— ' + memRef(mr.v) + fromTag(mr.from || mt.from) : '';
    $('practiceBtn').hidden = hasMemApp || !has(mt.v); $('presentBtn').hidden = !has(mt.v); if (window.__maybeShowPresentTip) window.__maybeShowPresentTip();
    var th = field('memoryVerseTheme');
    $('memoryTheme').textContent = th.v || '';
    $('memoryTheme').hidden = !has(th.v);
    var lt = field('memoryLastText'), lr = field('memoryLastRef'), mlast = memParts(wk, -1);
    if (mlast && !has(lt.v)) { lt = { v: mlast.text }; lr = { v: mlast.ref }; }
    $('memoryLastBlock').hidden = !has(lt.v);
    $('memoryLastText').innerHTML = esc(lt.v || '');
    $('memoryLastRef').innerHTML = has(lr.v) ? '— ' + memRef(lr.v) : '';
    var nt = field('memoryNextText'), nr = field('memoryNextRef'), mnext = memParts(wk, 1);
    if (mnext && !has(nt.v)) { nt = { v: mnext.text }; nr = { v: mnext.ref }; }
    $('memoryNextBlock').hidden = !has(nt.v);
    $('memoryNextText').innerHTML = esc(nt.v || '');
    $('memoryNextRef').innerHTML = has(nr.v) ? '— ' + memRef(nr.v) : '';

    // 이번 주 묵상 말씀: 주보 주일부터 토요일까지, 오늘 요일 강조
    var laNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
    var todayIdx = laNow.getDay();
    var pw = planWeek(b), mw = mcheyneWeek(b, pw, field('readings').v || []);
    var weekStart = mw ? new Date(mw.start + 'T00:00:00') : pw ? new Date(pw.start + 'T00:00:00') : b ? new Date(b.date + 'T00:00:00') : null;
    var diff = weekStart ? Math.floor((new Date(laNow.getFullYear(), laNow.getMonth(), laNow.getDate()) - weekStart) / 86400000) : -1;
    var inWeek = diff >= 0 && diff < 7;
    renderReadings(mw ? mw.items : pw ? pw.items : (field('readings').v || []), weekStart, inWeek ? todayIdx : -1, pw || (mw && mw.full) ? null : field('readings').from);
    document.querySelector('#h-readings [data-i18n]').textContent = t(mw && mw.full ? 'readingsMc' : 'readings');
    $('readHint').innerHTML = (mw ? (mw.full ? '' : '<span class="plan-note">' + t('mcNote') + '</span>') : pw ? '<span class="plan-note">' + fmt(t('planNote'), { range: esc(pw.range) }) + '</span>' : '') +
      ((mw || pw || has(field('readings').v)) && window.BibleReader ? t('readHint') : '');


    // 소식 / 일정 / 봉사 / 기도
    $('news').classList.toggle('titled', CFG.NEWS_TITLES === true);
    list('news', 'announcements', 'sec-news', CFG.NEWS_TITLES === true ? titledNews : function (s) { var c = newsCat(s); return '<li class="nc-' + c + '"><span class="news-chip">' + esc(t('nc_' + c)) + '</span>' + linkify(esc(s)) + '</li>'; });
    // 주간·월간 계획(샌프란시스코)은 일정 칸 하나로 합친다: 같은 날 같은 행사는 한 번만, 시간 있는 상세 줄이 우선
    var planMerged = has(field('weekPlan').v) || has(field('monthPlan').v);
    var groups = scheduleGroups(b, planMerged ? mergePlans(field('schedule').v || [], field('monthPlan').v || [], field('weekPlan').v || []) : (field('schedule').v || []));
    if (planMerged) groups.sort(function (a, c) { return !a.iso ? 1 : !c.iso ? -1 : a.iso < c.iso ? -1 : a.iso > c.iso ? 1 : 0; });
    // 일정이 많으면(월간 계획) 지난 날은 빼고, 앞으로 7일만 먼저 보여 주고 나머지는 「더 보기」로 접는다
    var upcoming = groups.filter(function (g) { return !g.iso || daysUntil(g.iso) >= 0; });
    var shown = groups.length > 6 && upcoming.length ? upcoming : groups;
    var nearN = shown.filter(function (g) { return !g.iso || daysUntil(g.iso) <= 7; }).length;
    if (shown.length - nearN < 2) nearN = shown.length;
    list('schedule', 'schedule', 'sec-schedule', function (g, k) {
      var later = k >= nearN ? ' sd-later' : '';
      if (!g.iso) return '<li class="sched-free' + later + '"><span class="sched-what">' + esc(g.rows[0].what) + '</span></li>';
      var dd = daysUntil(g.iso);
      var rel = dd === 0 ? t('today') : dd === 1 ? t('tomorrow') : dd > 1 ? fmt(t('inDays'), { n: dd }) : t('pastDay');
      var wd = (DAYS[state.lang] || DAYS.ko)[new Date(g.iso + 'T00:00').getDay()];
      var mon = state.lang === 'ko' ? g.mo + '월' : state.lang === 'zh' ? g.mo + '月' : new Date(g.iso + 'T00:00').toLocaleDateString(state.lang === 'es' ? 'es-US' : 'en-US', { month: 'short' });
      return '<li class="sched-day' + later + (dd === 0 ? ' today' : '') + (dd < 0 ? ' past' : '') + (new Date(g.iso + 'T00:00').getDay() === 0 ? ' sun' : '') + '" id="sd-' + g.iso + '">' +
        '<div class="sd-date"><small>' + esc(mon) + '</small><b>' + esc(String(Number(g.da))) + '</b><span>' + esc(wd) + '</span></div><div class="sd-body"><div class="sd-rel">' + esc(rel) + '</div>' +
        g.rows.map(function (r) {
          var m = String(r.what).match(/^((?:오전|오후)\s*\d{1,2}(?::\d{2})?\s*시?|\d{1,2}(?::\d{2})?\s*(?:AM|PM|am|pm|a\.m\.|p\.m\.)|\d{1,2}:\d{2})\s*·\s*(.+)$/);
          return '<div class="sd-ev"><span class="sd-what">' + (m ? '<span class="sd-time">' + esc(m[1]) + '</span> ' : '') + esc(m ? m[2] : r.what) + '</span></div>';
        }).join('') + '</div></li>';
    }, shown, true);
    var sl = $('schedule'); sl.classList.remove('open');
    var restN = shown.length - nearN;
    if (restN > 0) sl.insertAdjacentHTML('beforeend', '<li class="sd-toggle"><button type="button" data-more="' + esc(fmt(t('moreN'), { n: restN })) + '" data-less="' + esc(t('less')) + '">' + esc(fmt(t('moreN'), { n: restN })) + '</button></li>');
    renderMiniCal(b, groups);
    var mt2 = field('meetings');
    $('meetingsBlock').hidden = !has(mt2.v);
    $('meetingsN').textContent = has(mt2.v) ? (mt2.v || []).length : '';
    $('meetings').innerHTML = (mt2.v || []).map(function (s) {
      var p = split(s);
      return '<li><span class="m-name">' + esc(p[0]) + '</span><span class="m-time">' + esc(p.slice(1).join(' ')) + '</span></li>';
    }).join('');
    if (has(mt2.v)) $('sec-schedule').hidden = false;

    renderServe(b);
    list('weekplan', 'weekPlan', 'sec-weekplan', planRow);
    list('monthplan', 'monthPlan', 'sec-monthplan', planRow);
    if (planMerged) { $('sec-weekplan').hidden = true; $('sec-monthplan').hidden = true; }
    renderOffering();
    list('prayer', 'prayer', 'sec-prayer', function (s) { return '<li>' + esc(s) + '</li>'; });


    // 바로가기 (위쪽 + 아래쪽 메뉴)
    var navItems = NAV.filter(function (n) { return !$(n[1]).hidden; });
    $('quicknav').innerHTML = navItems.map(function (n) {
      return '<a href="#' + n[1] + '">' + ico(n[2]) + '<span>' + esc(T[L].nav[n[0]]) + '</span></a>';
    }).join('');
    $('bottomnav').innerHTML = navItems.map(function (n) {
      return '<a href="#' + n[1] + '" data-sec="' + n[1] + '"' + (n[1] === activeSec ? ' aria-current="true"' : '') + '>' + ico(n[2]) + '<span>' + esc(T[L].nav[n[0]]) + '</span></a>';
    }).join('');
    observeSections(navItems);

    // 하단
    var r = state.resp || {};
    var upd = r.lastUpdated ? new Date(r.lastUpdated) : null;
    $('updated').textContent = upd && !isNaN(upd) ? t('updated') + ': ' + upd.toLocaleString({ ko: 'ko-KR', en: 'en-US', es: 'es-US', zh: 'zh-CN' }[L], { dateStyle: 'medium', timeStyle: 'short' }) : '';
    var ldd = langData().data || {};
    var addr = CFG.ADDRESS || ldd.address, phone = CFG.PHONE || ldd.phone;
    $('churchInfo').innerHTML = [addr, phone ? '<a href="tel:' + esc(phone.replace(/[^\d+]/g, '')) + '">' + esc(phone) + '</a>' : '', CFG.WEBSITE ? '<a href="' + esc(CFG.WEBSITE) + '" target="_blank" rel="noopener">' + esc(CFG.WEBSITE.replace(/^https?:\/\//, '')) + '</a>' : ''].filter(Boolean).join(' · ');

    syncUrl();
    measure();
  }

  // 일정 + 월간 계획 + 주간 계획 → 한 목록('12/16 | 내용' 꼴).
  //  - 같은 날 같은 행사(' - ' 앞 이름이 같음)면 시간 있는 상세 줄을 남기고, 계획에만 있는 덧붙임(인도자 등)은 괄호로 붙인다.
  //  - 주간 계획은 그날 다른 줄이 하나도 없을 때만 넣는다(표기만 다른 중복 방지).
  function mergePlans(sched, month, week) {
    function dkey(line) { var m = String(split(line)[0] || '').match(/(\d{1,2})\s*[\/.]\s*(\d{1,2})/); return m ? (+m[1]) + '/' + (+m[2]) : ''; }
    function body(line) { var p = split(line); return p.length > 1 ? p.slice(1).join(' · ') : String(line); }
    function core(t) { return String(t).split(/\s+-\s+/)[0].replace(/[\s,.]+$/, '').toLowerCase(); }
    var out = sched.map(function (l) { return { k: dkey(l), line: String(l) }; });
    function sameDay(k) { return out.filter(function (o) { return o.k && o.k === k; }); }
    month.forEach(function (l) {
      var k = dkey(l);
      if (!k) { out.push({ k: '', line: String(l) }); return; }
      // 월간 칸 하나에 여러 행사가 쉼표로 들어 있다('주일말씀, 성도교제의 밤')
      String(body(l)).split(/\s*,\s*(?=\S)/).forEach(function (ev) {
        var ce = core(ev);
        var hit = sameDay(k).filter(function (o) { var c = core(body(o.line)); return c === ce || c.indexOf(ce) === 0 || ce.indexOf(c) === 0; })[0];
        if (hit) {
          var extra = String(ev).split(/\s+-\s+/).slice(1).join(' - ').trim();
          if (extra && hit.line.indexOf(extra) === -1) hit.line += ' (' + extra + ')';
          return;
        }
        out.push({ k: k, line: split(l)[0] + ' | ' + ev });
      });
    });
    week.forEach(function (l) { var k = dkey(l); if (!k || !sameDay(k).length) out.push({ k: k, line: String(l) }); });
    return out.map(function (o) { return o.line; });
  }

  // 샌프란시스코 소식지 칸: "요일/날짜 | 내용" 한 줄씩 (주간 계획·월간 계획)
  function planRow(line) {
    var p = split(line);
    return p.length > 1 ? '<li><span class="p-k">' + esc(p[0]) + '</span><span class="p-v">' + esc(p.slice(1).join(' · ')) + '</span></li>' : '<li><span class="p-v">' + esc(line) + '</span></li>';
  }
  // 헌금 안내: 안내 문구 줄들 + QR 이미지(offeringQr). 이미지는 https 또는 같은 사이트 경로만 허용
  function renderOffering() {
    var o = field('offering'), q = field('offeringQr').v, img = $('offeringQr');
    var okQr = typeof q === 'string' && /^(https:\/\/|data\/[\w\/.\-]+$)/.test(q.trim()) && q.indexOf('..') === -1;
    $('sec-offering').hidden = !has(o.v) && !okQr;
    $('offeringList').innerHTML = (o.v || []).map(planRow).join('');
    img.hidden = !okQr;
    if (okQr) { img.src = q.trim(); img.alt = t('offerQr'); } else img.removeAttribute('src');
  }

  function list(elId, key, secId, tpl, items, keepFrom) {
    var f = items ? { v: items, from: keepFrom ? field(key).from : null } : field(key);
    var items = f.v || [];
    $(secId).hidden = !items.length;
    $(elId).innerHTML = items.map(tpl).join('');
    var h = $(secId).querySelector('.eyebrow');
    var old = h.querySelector('.from'); if (old) old.remove();
    if (f.from && f.from !== state.lang) h.insertAdjacentHTML('beforeend', fromTag(f.from));
  }

  // 일정 줄('11/11(수) | 수요기도회 …')에서 날짜를 읽어 같은 날끼리 묶음 (날짜를 못 읽으면 한 줄씩 그대로)
  function localISO(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function daysUntil(iso) { var n = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })); return Math.round((new Date(iso + 'T00:00') - new Date(localISO(n) + 'T00:00')) / 864e5); }
  function scheduleGroups(b, lines) {
    var base = (b && b.date && /^\d{4}-\d{2}-\d{2}/.test(b.date)) ? new Date(b.date.slice(0, 10) + 'T00:00') : new Date();
    var groups = [], WD = DAYS[state.lang] || DAYS.ko;
    lines.forEach(function (line) {
      var p = split(line), head = p.length > 1 ? p[0] : '', what = p.length > 1 ? p.slice(1).join(' · ') : String(line);
      var m = head.match(/(\d{1,2})\s*[\/.월]\s*(\d{1,2})/);
      var mo = m && +m[1], da = m && +m[2], y = base.getFullYear();
      if (m && mo >= 1 && mo <= 12) { if (mo < base.getMonth() + 1 - 6) y++; else if (mo > base.getMonth() + 1 + 6) y--; }
      var dt = m ? new Date(y, mo - 1, da) : null;
      if (!dt || dt.getMonth() !== mo - 1 || dt.getDate() !== da) { groups.push({ iso: '', rows: [{ what: String(line) }] }); return; }
      var iso = localISO(dt);
      // 날짜 앞칸의 남은 글(시간 등)은 제목 앞에 붙여 보존: '2/24 7 PM | 행사' → '7 PM · 행사'
      var rest = head.replace(m[0], '').replace(/[()（）]/g, ' ').replace(/(주일|일|월|화|수|목|금|토|Sun|Mon|Tue|Wed|Thu|Fri|Sat|Dom|Lun|Mar|Mié|Mie|Jue|Vie|Sáb|Sab)\.?(?![A-Za-z가-힣])/gi, ' ').replace(/\s+/g, ' ').trim();
      if (rest) what = rest + ' · ' + what;
      var g = groups.filter(function (x) { return x.iso === iso; })[0];
      if (g) g.rows.push({ what: what });
      else groups.push({ iso: iso, mo: mo, da: da, wd: WD[dt.getDay()], rows: [{ what: what }] });
    });
    return groups;
  }

  /* ── 일정 위 2주 달력: 소식지 주일부터 2주, 일정 있는 날 점 ── */
  function renderMiniCal(b, groups) {
    var el = $('miniCal');
    var dated = groups.filter(function (g) { return g.iso; });
    if (!dated.length || !b || !DATE_RE.test(String(b.date).slice(0, 10))) { el.innerHTML = ''; el.hidden = true; return; }
    el.hidden = false;
    var start = new Date(String(b.date).slice(0, 10) + 'T00:00'); start.setDate(start.getDate() - start.getDay());
    var has = {}; dated.forEach(function (g) { has[g.iso] = (has[g.iso] || 0) + g.rows.length; });
    var todayISO = localISO(new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })));
    var WD = DAYS[state.lang] || DAYS.ko;
    var head = state.lang === 'ko' ? start.getFullYear() + '년 ' + (start.getMonth() + 1) + '월' : state.lang === 'zh' ? start.getFullYear() + '年' + (start.getMonth() + 1) + '月' : start.toLocaleDateString(state.lang === 'es' ? 'es-US' : 'en-US', { month: 'long', year: 'numeric' });
    var cells = '', last = dated.reduce(function (m, g) { return g.iso > m ? g.iso : m; }, '');
    // 일정이 2주 뒤까지 있으면(월간 계획) 그 주까지 달력을 늘린다(최대 6주)
    var weeks = Math.min(6, Math.max(2, Math.floor((new Date(last + 'T00:00') - start) / 604800000) + 1));
    var endD = new Date(start); endD.setDate(start.getDate() + weeks * 7 - 1);
    if (endD.getMonth() !== start.getMonth()) head += ' – ' + (state.lang === 'ko' ? (endD.getMonth() + 1) + '월' : state.lang === 'zh' ? (endD.getMonth() + 1) + '月' : endD.toLocaleDateString(state.lang === 'es' ? 'es-US' : 'en-US', { month: 'long' }));
    for (var i = 0; i < weeks * 7; i++) {
      var d = new Date(start); d.setDate(start.getDate() + i);
      var iso = localISO(d);
      cells += (has[iso] ? '<button type="button" data-day="' + iso + '"' : '<span') + ' class="mc-d' + (iso === todayISO ? ' today' : '') + (iso < todayISO ? ' past' : '') + (d.getDay() === 0 ? ' sun' : '') + '">' + d.getDate() + (has[iso] ? '<i></i></button>' : '</span>');
    }
    el.innerHTML = '<div class="mc-head"><b>' + esc(head) + '</b></div><div class="mc-grid">' + WD.map(function (w, i) { return '<span class="mc-w' + (i === 0 ? ' sun' : '') + '">' + esc(w) + '</span>'; }).join('') + cells + '</div>';
  }

  function linkify(s) {
    return s.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
      .replace(/(\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4})/g, function (m) { return '<a href="tel:' + m.replace(/\D/g, '') + '">' + m + '</a>'; });
  }

  /* ── 이번 주 읽을 곳 (매일 성경 앱 「이번 주 읽을 곳」과 같은 모양): 요일 → 장 타일, 읽음 표시는 이 기기에 저장 ── */
  /* ── 읽음 표시: 로그인하면 매일 성경 앱과 같은 기록(계정의 log·done)을 쓰고, 아니면 이 기기에만 저장 ──
     매일 성경의 교회 묵상 일정표는 data/reading-plan.json 을 장 단위로 펼친 것이라, 같은 방법으로 칸 번호를 맞춥니다 */
  function chaptersOf(r) { var out = []; for (var c = r.c1; c <= (r.c2 || r.c1); c++) out.push(r.book + '.' + c); return out; }
  function planItems(d) {
    var out = [];
    ((state.plan && state.plan[d]) || []).forEach(function (e) {
      if (/^\s*\(/.test(e)) return;
      BibleReader.parse(e).forEach(function (r) { if (!r.v1) out = out.concat(chaptersOf(r)); });
    });
    return out;
  }
  function churchKey(plans, d) {
    var p = (plans || []).filter(function (x) { return String(x.id).indexOf('church:') === 0 && String(x.year) === d.slice(0, 4) && x.start <= d; })[0];
    return p ? p.year + ':' + p.id : null;
  }
  function weekDates(d) { var out = [], x = new Date(d + 'T00:00'); for (var i = 0; i < 7; i++) { out.push(isoOf(x)); x.setDate(x.getDate() + 1); } return out; }
  function chapterRead(bs, d, ch) {
    var key = churchKey(bs.plans, d), idx = planItems(d).indexOf(ch);
    if (key && idx >= 0 && bs.done[key] && bs.done[key][d] && bs.done[key][d][idx]) return true;
    return weekDates(d).some(function (x) { return (bs.log[x] || []).indexOf(ch) !== -1; });
  }
  /* 맥체인 날: 매일 성경에서 맥체인을 쓰는 사람은 앱과 같은 체크(done)를 그대로 보여 주고 고친다.
     안 쓰는 사람은 장 전체는 읽은 기록(log)으로, 절이 나뉜 곳(시편 119편 등)은 장 기록으로 구분할 수 없어 이 기기에 적는다 */
  function mcMark(bs, d, r) {
    var i = -1;
    McheynePlan.itemsOn(d).forEach(function (x, k) { if (x.book === r.book && x.c1 === r.c1 && (x.v1 || 0) === (r.v1 || 0)) i = k; });
    return { key: i >= 0 ? McheynePlan.planKey(bs.plans, d) : null, i: i };
  }
  function localOnly(bs, day, r) { return !bs || !day.date || (mcOn(isoOf(day.date)) && !!r.v1 && !mcMark(bs, isoOf(day.date), r).key); }
  function tileOn(day, r) {
    if (!localOnly(state.bible, day, r)) {
      var d = isoOf(day.date), mk = mcOn(d) ? mcMark(state.bible, d, r) : null;
      if (mk && mk.key) return !!(((state.bible.done[mk.key] || {})[d] || {})[mk.i]);
      // 기록(log)은 체크한 날로 적혀 그 주 밖에서 체크한 것(미리 읽기·밀린 것)은 못 찾는다 → 이 기기에 적어 둔 날짜별 표시도 본다
      var logged = chaptersOf(r).every(function (ch) { return chapterRead(state.bible, d, ch); });
      if (logged || !mk) return logged;
    }
    return !!readStore()[day.key + '|' + BibleReader.label(r, 'ko')];
  }
  function laToday() { return localISO(new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }))); }
  function applyRead(bs, d, chs, on) {
    var key = churchKey(bs.plans, d), items = planItems(d), today = laToday();
    chs.forEach(function (ch) {
      var idx = items.indexOf(ch);
      if (on) {
        if (key && idx >= 0) ((bs.done[key] = bs.done[key] || {})[d] = bs.done[key][d] || {})[idx] = today;
        var log = (bs.log[today] = bs.log[today] || []); if (log.indexOf(ch) === -1) log.push(ch);
      } else {
        if (key && idx >= 0 && bs.done[key] && bs.done[key][d]) { delete bs.done[key][d][idx]; if (!Object.keys(bs.done[key][d]).length) delete bs.done[key][d]; if (!Object.keys(bs.done[key]).length) delete bs.done[key]; }
        weekDates(d).concat([today]).forEach(function (x) { var l = bs.log[x]; if (!l) return; var i = l.indexOf(ch); if (i !== -1) l.splice(i, 1); if (!l.length) delete bs.log[x]; });
      }
    });
  }
  function markTile(bs, d, r, on) {
    var mk = mcOn(d) ? mcMark(bs, d, r) : null;
    if (mk && mk.key) {
      var all = bs.done[mk.key] = bs.done[mk.key] || {}, row = all[d] = all[d] || {};
      if (on) row[mk.i] = laToday(); else delete row[mk.i];
      if (!Object.keys(row).length) delete all[d];
      if (!Object.keys(all).length) delete bs.done[mk.key];
    }
    if (!(mk && r.v1)) applyRead(bs, d, chaptersOf(r), on);   // 장의 일부만 읽는 곳은 「읽은 장」으로 세지 않는다
  }
  function toggleRead(day, r, localId, on) {
    if (!day || !r) return;
    if (window.ChurchAccount && !localOnly(state.bible, day, r)) {
      var d = isoOf(day.date);
      if (mcOn(d) && !mcMark(state.bible, d, r).key) saveLocalRead(localId, on);
      markTile(state.bible, d, r, on); render(); // 바로 보이게
      window.ChurchAccount.bible.update(function (cur) { markTile(cur, d, r, on); })
        .then(function (res) { if (res) { state.bible = res; render(); } })
        .catch(function () { toast(t('saveFail')); loadBible(); });
      return;
    }
    saveLocalRead(localId, on); render();
  }
  function saveLocalRead(id, on) {
    var m = readStore(); if (on) m[id] = Date.now(); else delete m[id];
    store('bb_read', JSON.stringify(m));
  }
  function loadBible() {
    if (!window.ChurchAccount || !window.ChurchAccount.user()) return;
    window.ChurchAccount.bible.get().then(function (st) {
      if (!window.ChurchAccount.user()) return;
      st = st || {};
      state.bible = { log: st.log || {}, done: st.done || {}, plans: st.plans || [] };
      render();
    }).catch(function () {});
  }
  // 매일 성경에서 읽고 돌아오면 새 기록을 다시 받아 옵니다
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && state.bible) loadBible(); });

  function readStore() { try { return JSON.parse(store('bb_read') || '{}') || {}; } catch (e) { return {}; } }
  function renderReadings(items, weekStart, todayIdx, from) {
    $('sec-readings').hidden = !items.length;
    var h = $('sec-readings').querySelector('.eyebrow'), old = h.querySelector('.from'); if (old) old.remove();
    if (from && from !== state.lang) h.insertAdjacentHTML('beforeend', fromTag(from));
    if (!items.length) { $('readings').innerHTML = ''; return; }
    if (state.readDay == null || state.readDay >= items.length) state.readDay = todayIdx >= 0 && todayIdx < items.length ? todayIdx : 0;
    var days = items.map(function (s, i) {
      var p = split(s), d = null;
      if (weekStart) { d = new Date(weekStart); d.setDate(weekStart.getDate() + i); }
      var refsTxt = p.slice(1).join(' ');
      var refs = window.BibleReader ? BibleReader.parse(refsTxt) : [];
      var key = (d ? isoOf(d) : 'w' + i);
      return { label: p[0], date: d, refsTxt: refsTxt, refs: refs, key: key };
    });
    var cur = days[state.readDay];
    state.readCur = cur;
    var strip = '<div class="days" role="tablist">' + days.map(function (d, i) {
      var n = d.refs.length, got = d.refs.filter(function (r) { return tileOn(d, r); }).length;
      return '<button type="button" class="day' + (i === todayIdx ? ' now' : '') + (n && got === n ? ' full' : '') + '" data-rday="' + i + '" role="tab" aria-selected="' + (i === state.readDay) + '"><span>' + esc(d.label) + '</span><i>' + (d.date ? d.date.getDate() : '') + '</i></button>';
    }).join('') + '</div>';
    var body;
    if (cur.refs.length) {
      var got = 0;
      var tiles = cur.refs.map(function (r) {
        var lb = BibleReader.label(r, state.lang), id = cur.key + '|' + BibleReader.label(r, 'ko'), on = tileOn(cur, r);
        if (on) got++;
        var m = lb.match(/^(.*?)\s*(\d[\d\s:\-–,]*\S*)$/) || [null, lb, ''];
        return '<div class="rd-tile' + (on ? ' on' : '') + '"><a class="rd-go" href="' + esc(BibleReader.appUrl([r], state.lang)) + '" target="_blank" rel="noopener" title="' + esc(t('readOpen')) + '"><small>' + esc(m[1]) + '</small><b>' + esc(m[2] || '') + '</b></a>' +
          '<button type="button" class="chk" data-rchk="' + esc(id) + '" data-ri="' + cur.refs.indexOf(r) + '" aria-pressed="' + on + '" aria-label="' + esc(lb + ' ' + t('readMark')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>';
      }).join('');
      var pct = Math.round(got * 100 / cur.refs.length);
      body = '<div class="rd-prog"><div class="rd-prog-top"><span>' + esc((state.readDay === todayIdx ? t('today') + ' ' : cur.label + ' · ') + t('readProg')) + '</span><b>' + got + '/' + cur.refs.length + '</b></div><div class="rd-bar"><i style="width:' + pct + '%"></i></div></div>' +
        '<div class="rd-grid">' + tiles + '</div>';
    } else {
      body = '<p class="rd-none">' + esc(cur.refsTxt && !/^—$/.test(cur.refsTxt) ? cur.refsTxt : t('noReading')) + '</p>';
    }
    $('readings').innerHTML = strip + body;
    $('bibleHome').hidden = store('bb_biblehome') === '1';
  }

  /* ── 암송 연습: 단어 일부를 가리고 눌러서 확인 ── */
  function renderVerse(text) {
    var el = $('memoryText');
    el.classList.toggle('practice', state.practice);
    $('practiceBtn').setAttribute('aria-pressed', String(state.practice));
    $('practiceHint').hidden = !state.practice;
    if (!state.practice) { el.textContent = text; return; }
    // 중국어는 띄어쓰기가 없어 두 글자씩 나눠 가린다
    var words = /[\u4e00-\u9fff]/.test(text) && !/[가-힣]/.test(text) ? text.match(/[\u4e00-\u9fff]{1,2}|\s+|[^\u4e00-\u9fff\s]+/g) : text.split(/(\s+)/);
    var n = 0;
    el.innerHTML = words.map(function (w) {
      if (/^\s+$/.test(w) || !w) return w;
      if (/^[，。；：、！？“”‘’（）]+$/.test(w)) return esc(w);
      n++;
      var hide = n % 2 === 0 || n % 5 === 0;
      return '<span class="w' + (hide ? ' h' : '') + '"' + (hide ? ' role="button" tabindex="0"' : '') + '>' + esc(w) + '</span>';
    }).join('');
  }

  /* ── 봉사 안내: 역할마다 이번 주 / 다음 주를 함께 표시 ── */
  function shortDate(iso, add) {
    if (!iso) return '';
    var d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + add);
    return (d.getUTCMonth() + 1) + '/' + d.getUTCDate();
  }
  // 봉사 종류별 색·아이콘 (한국어·영어·스페인어 이름 모두 인식)
  var SERVE_CATS = [
    ['memory', '📖', /암송|memory verse|recitaci|versícul|versicul/i],
    ['meal', '🍚', /식사|설거지|lunch|dishes|comida|trastes|meal|kitchen|cocina|午餐/i],
    ['child', '👶', /유아|영아|toddler|nursery|child|guarder|niños|ninos/i],
    ['safety', '🛡️', /안전|주차|security|parking|seguridad|estacionamiento/i],
    ['guide', '🙋', /안내|정문|본당|greet|usher|entrance|main hall|guía|guia|entrada|santuario|bienvenida/i],
  ];
  function serveCat(role) {
    for (var i = 0; i < SERVE_CATS.length; i++) if (SERVE_CATS[i][2].test(role)) return SERVE_CATS[i];
    return ['other', '🤝'];
  }

  /* ── 묵상 말씀 읽기 ── */
  function readLang() { var l = langData().lang; return l === 'ko' || l === 'es' ? l : 'en'; }
  function openReader(day, refsTxt) {
    var refs = BibleReader.parse(refsTxt);
    $('readerDay').textContent = day;
    $('readerRefs').textContent = refs.map(function (r) { return BibleReader.label(r, 'ko'); }).join(' · ');
    $('readerClose').textContent = t('readerClose');
    $('readerBody').innerHTML = '<p class="reader-loading">' + esc(t('loadingShort')) + '</p>';
    $('readerDialog').showModal();
    $('readerBody').scrollTop = 0;
    BibleReader.loadKorean(refs).then(function (parts) {
      // 장마다 접어 두고, 누르면 그 장만 펼침 (한 번에 한 장)
      var items = [];
      parts.forEach(function (part) {
        part.chapters.forEach(function (ch) { items.push({ name: part.book + ' ' + ch.c + (part.book === '시편' ? '편' : '장'), ch: ch }); });
      });
      var html = items.map(function (it, i) {
        var next = items[i + 1];
        return '<details class="rc" data-i="' + i + '">' +
          '<summary><span class="rc-num">' + (i + 1) + '</span><span class="rc-name">' + esc(it.name) +
          '<small>' + it.ch.verses.length + t('verses') + '</small></span>' +
          '<span class="rc-act"><span class="rc-open">' + esc(t('rcOpen')) + ' ▼</span><span class="rc-close">' + esc(t('rcClose')) + ' ▲</span></span></summary>' +
          '<div class="rc-body"><p>' + it.ch.verses.map(function (v) { return '<span class="vn">' + v.n + '</span>' + esc(v.t); }).join(' ') + '</p>' +
          '<div class="rc-foot">' + (next ? '<button type="button" class="rc-next" data-next="' + (i + 1) + '">' + esc(t('rcNext')) + ': ' + esc(next.name) + ' ▶</button>' : '') +
          '<button type="button" class="rc-fold" data-fold="' + i + '">' + esc(t('rcClose')) + ' ▲</button></div></div></details>';
      }).join('');
      $('readerBody').innerHTML = (t('readerTip') ? '<p class="reader-tip">' + t('readerTip') + '</p>' : '') + html + '<p class="reader-src">' + esc(t('readerSource')) + '</p>';
    }).catch(function () {
      $('readerBody').innerHTML = '<p class="reader-loading">' + esc(t('readerFail')) + '</p>';
    });
  }

  function renderServe(b) {
    var cur = field('volunteers').v || [], nxt = field('volunteersNext').v || [], mon = field('volunteersMonthly').v || [];
    var order = [], map = {};
    function add(list, which) {
      list.forEach(function (s, idx) {
        var p = split(s);
        var role = p.length > 1 ? p[0] : '', names = p.length > 1 ? p.slice(1).join(', ') : s;
        if (!map[role]) { map[role] = { cur: '', nxt: '', curI: [], nxtI: [] }; order.push(role); }
        map[role][which + 'I'].push(idx);
        map[role][which] = map[role][which] ? map[role][which] + ', ' + names : names;
      });
    }
    add(cur, 'cur'); add(nxt, 'nxt');
    var hasNext = nxt.length > 0;
    if (!hasNext) state.serveWeek = 'this';
    var which = state.serveWeek === 'next' ? 'nxt' : 'cur';
    var dCur = b ? shortDate(b.date, 0) : '', dNxt = b ? shortDate(b.date, 7) : '';
    $('serveTabs').hidden = !hasNext;
    $('serveTabs').innerHTML = hasNext ? [['this', t('thisWeekServe'), dCur], ['next', t('nextWeekServe'), dNxt]].map(function (x) {
      return '<button type="button" role="tab" data-sweek="' + x[0] + '" aria-selected="' + (state.serveWeek === x[0]) + '">' + esc(x[1]) + (x[2] ? ' <small>' + x[2] + '</small>' : '') + '</button>';
    }).join('') : '';
    var mine = myName().toLowerCase();
    var rows = order.filter(function (role) { return map[role][which]; }).map(function (role) {
      var names = map[role][which];
      return { role: role, names: names, s: (role + ' ' + names).toLowerCase(), idx: map[role][which + 'I'] };
    });
    // 내 이름은 다른 언어 소식지(같은 줄 순서)에서도 찾아, 영어·스페인어 화면에서도 내 봉사를 알아봅니다
    var myIdx = {};
    if (mine && state.view) LANGS.forEach(function (lg) {
      var arr = state.view[lg] && state.view[lg][which === 'nxt' ? 'volunteersNext' : 'volunteers'];
      (arr || []).forEach(function (x, i) { if (String(x).toLowerCase().indexOf(mine) !== -1) myIdx[i] = 1; });
    });
    var myRoles = [];
    if (mine) {
      rows.forEach(function (r) { r.mine = r.s.indexOf(mine) !== -1 || r.idx.some(function (i) { return myIdx[i]; }); if (r.mine) myRoles.push(r.role || '—'); });
      rows.sort(function (a, b) { return (b.mine ? 1 : 0) - (a.mine ? 1 : 0); });
    }
    var LIMIT = rows.length > 6 ? 5 : rows.length;
    $('serve').innerHTML = rows.map(function (r, i) {
      var cat = serveCat(r.role), shown = nameLang(r.names);
      return '<li class="serve-row sc-' + cat[0] + (r.mine ? ' mine' : '') + (i >= LIMIT ? ' extra' : '') + '" data-s="' + esc(r.s) + '">' +
        '<span class="sr-role"><span class="hl">' + esc(r.role || '—') + '</span>' + (r.mine ? ' <em class="my-badge">' + esc(t('myBadge')) + '</em>' : '') + '</span><span class="sr-names hl">' + esc(shown) + '</span>' + avatars(shown) + '</li>';
    }).join('');
    state.serveExtra = Math.max(0, rows.length - LIMIT);
    state.myRoles = myRoles;
    $('serveMonthlyBlock').hidden = !mon.length;
    $('serveMonthlyN').textContent = mon.length || '';
    $('serveMonthly').innerHTML = mon.map(function (s) {
      var p = split(s);
      var cat = serveCat(p[0]), shown = nameLang(p.slice(1).join(', '));
      return '<li class="serve-row sc-' + cat[0] + '" data-s="' + esc(s.toLowerCase()) + '"><span class="sr-role hl">' + esc(p[0]) + '</span><span class="sr-names hl">' + esc(shown) + '</span>' + avatars(shown) + '</li>';
    }).join('');
    $('sec-serve').hidden = !order.length && !mon.length;
    // 개인 이름 대신 구역 이름만 적는 교회는 이름 찾기·내 봉사를 쓰지 않는다
    $('serveSearchWrap').hidden = CFG.SERVE_NAMES === false || order.length + mon.length < 5;
    $('myServe').hidden = CFG.SERVE_NAMES === false;
    filterServe();
  }

  // 이름 머리글자 동그라미 (최대 4개 + 나머지 수). 괄호 안 영어 이름 등은 빼고 셉니다
  function avatars(names) {
    if (CFG.SERVE_NAMES === false) return '';
    var list = String(names || '').replace(/\([^)]*\)/g, '').split(/\s*[,،、·]\s*/).map(function (x) { return x.replace(/^(?:[A-Z]\.\s*)/, '').trim(); }).filter(Boolean);
    if (!list.length) return '';
    var shown = list.slice(0, 4).map(function (n, i) { return '<i class="av av' + (i % 4) + '">' + esc(n.charAt(0).toUpperCase()) + '</i>'; }).join('');
    return '<span class="avs" aria-hidden="true">' + shown + (list.length > 4 ? '<i class="av more">' + esc(fmt(t('more'), { n: list.length - 4 })) + '</i>' : '') + '</span>';
  }

  /* ── 내 봉사: 이름을 이 휴대폰에만 저장(서버로 보내지 않음) ── */
  function myName() { return (store('bb_myname') || '').trim(); }
  function renderMy(q, any) {
    var n = myName(), h = '';
    if (n) {
      var roles = state.myRoles || [];
      h = '<div class="my-line"><span class="my-chip">' + esc(fmt(t('myName'), { n: n })) + '</span><button type="button" class="my-btn" data-my="clear">' + esc(t('myChange')) + '</button></div>' +
        '<p class="my-sum">' + (roles.length ? '<b>' + esc(t('myBadge')) + '</b> · ' + roles.map(esc).join(', ') : esc(t('myNone'))) + '</p>';
    } else if (q && any && q.length >= 2) {
      h = '<button type="button" class="my-save" data-my="save">' + esc(fmt(t('mySave'), { n: $('serveSearch').value.trim() })) + '</button>';
    } else {
      h = '<p class="my-hint">' + esc(t('myHint')) + '</p>';
    }
    $('myServe').innerHTML = h;
  }
  // 이름 표시: 한국어면 한글 이름, 영어·스페인어면 괄호 안 영어 이름 (검색은 둘 다 됨)
  function pickName(main, par) {
    var hm = /[가-힣]/.test(main), hp = /[가-힣]/.test(par);
    if (hm === hp) return null;
    var pre = (main.match(/^([A-Z]\.\s*)/) || ['', ''])[1];
    if (state.lang === 'ko' && !hm && pre) return pre + par;
    if (state.lang === 'ko') return hm ? main : par;
    return hm ? par : main;
  }
  function nameLang(s) {
    s = String(s || '');
    var w = s.match(/^([^()]+?)\s*\(([^()]*,[^()]*)\)\s*$/);
    if (w) { var c = pickName(w[1], w[2]); if (c) return c.trim(); }
    return s.replace(/([^,()]+?)\s*\(([^()]*)\)/g, function (all, main, par) { var c = pickName(main.trim(), par.trim()); return c === null ? all : (/^\s/.test(main) ? ' ' : '') + c; });
  }
  /* 「제목 — 내용」 소식: 제목은 굵게 한 줄, 내용은 아래에. 언어별 문구나 「|」로 나눈 말은 한 줄씩 */
  function titledNews(s) {
    var m = /^(.{1,60}?) — ([\s\S]+)$/.exec(String(s).trim());
    var body = m ? m[2] : String(s), rows = body.split(' · ');
    var labelled = rows.map(function (r) { return /^([^:：\d]{1,30})[:：](?!\/\/)\s*(.+)$/.exec(r); });
    var html;
    if (rows.length > 1 && labelled.every(Boolean)) {
      html = '<dl>' + labelled.map(function (r) { return '<div><dt>' + esc(r[1].trim()) + '</dt><dd>' + linkify(esc(r[2])) + '</dd></div>'; }).join('') + '</dl>';
    } else html = body.split(/\s*[|ㅣ]\s*/).filter(Boolean).map(function (r) { return '<p>' + linkify(esc(r)) + '</p>'; }).join('');
    return '<li>' + (m ? '<h3>' + esc(m[1]) + '</h3>' : '') + html + '</li>';
  }
  /* ── 소식 분류 ── */
  var NEWS_CATS = [
    ['offering', /헌금|offering|ofrenda|diezmo|奉献/i],
    ['family', /장례|결혼|출산|별세|소천|축하|위로|funeral|wedding|birth|condolence|boda|funeral|nacimiento/i],
    ['welcome', /새가족|새 가족|환영|방문|welcome|bienvenid/i],
    ['prayer', /기도|prayer|oraci/i],
    ['serve', /봉사|자원|volunteer|servicio|voluntari/i],
    ['event', /수련회|행사|세미나|모임|캠프|성경공부|retreat|event|seminar|camp|meeting|retiro|evento|campamento|reuni|聚会|布道会|培灵会/i],
  ];
  function newsCat(s) { for (var i = 0; i < NEWS_CATS.length; i++) if (NEWS_CATS[i][1].test(s)) return NEWS_CATS[i][0]; return 'notice'; }

  function filterServe() {
    var q = ($('serveSearch').value || '').trim().toLowerCase();
    var any = false;
    var monthHit = false;
    document.querySelectorAll('#serve > li, #serveMonthly > li').forEach(function (li) {
      var hit = !q || li.getAttribute('data-s').indexOf(q) !== -1;
      li.hidden = !hit || (!q && !state.serveAll && li.classList.contains('extra')); if (hit) any = true;
      if (q && hit && li.parentNode.id === 'serveMonthly') monthHit = true;
      li.querySelectorAll('.hl').forEach(function (sp) {
        var txt = sp.textContent;
        sp.innerHTML = q && hit ? esc(txt).replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '<mark>$&</mark>') : esc(txt);
      });
    });
    var msg = $('serve').querySelector('.nomatch'); if (msg) msg.remove();
    if (q && !any) $('serve').insertAdjacentHTML('beforeend', '<li class="full nomatch"><span class="empty">' + esc(t('noName')) + '</span></li>');
    if (monthHit) $('serveMonthlyBlock').open = true;
    var extra = state.serveExtra || 0;
    $('serveMore').hidden = !!q || !extra;
    $('serveMore').textContent = state.serveAll ? t('less') : fmt(t('moreN'), { n: extra });
    renderMy(q, any);
  }

  function syncUrl() {
    // 보고 있는 언어를 주소에 남겨 둠: 카톡 → 사파리/크롬으로 열기, 홈 화면에 추가할 때 언어가 그대로 따라감
    var p = new URLSearchParams(location.search);
    p.set('lang', preferredLang);
    if (CFG.CHURCH && (CFG.CHURCH.key || CFG.CHURCH.visiting)) p.set('church', CFG.CHURCH.slug); else p.delete('church');   // 새로고침해도 보던 교회 유지(기본 교회면 주소에 안 남김)
    p.delete('source');
    if (state.week && state.weeks[0] !== state.week) p.set('week', state.week); else p.delete('week');
    p.delete('size');
    var q = p.toString();
    var u = location.pathname + (q ? '?' + q : '') + location.hash;
    try { history.replaceState(null, '', u); } catch (e) {}
  }

  function measure() {
    var h = document.querySelector('.topbar').offsetHeight;
    document.documentElement.style.setProperty('--topbar-h', h + 'px');
  }

  function toast(msg) {
    var el = $('toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function shareUrl() {
    // 다른 교회는 전용 주소를 나눠야 받은 사람이 그 교회로 바로 들어온다
    return location.origin + location.pathname + (CKEY ? CFG.CHURCH.slug + '/' : '');
  }

  /* ── 구글 계정 (account.js): 매일 성경 앱과 같은 계정. 로그인하면 언어·글씨 크기·화면 설정을 다른 기기와 함께 씀 ── */
  function syncAccount(patch) { if (window.ChurchAccount) return window.ChurchAccount.save(patch); }
  function mountAccount() {
    if (!window.ChurchAccount) return;
    window.ChurchAccount.mount($('acctSlot'), {
      app: 'bulletin',
      getLang: function () { return state.lang; },
      inline: true,
      collect: function () { return { lang: preferredLang, size: state.size, theme: themeMode(), defaultChurch: defaultChurch() }; },
      merge: function (server, local) { return { lang: server.lang || local.lang, size: server.size || local.size, theme: server.theme || local.theme, defaultChurch: server.defaultChurch || local.defaultChurch }; },
      onUser: function (u) { state.bible = null; render(); if (u) loadBible(); },
      apply: function (m) {
        var redraw = false;
        if (m.theme && m.theme !== themeMode()) { store('bb_theme', m.theme); applyTheme(m.theme); redraw = true; }
        // 계정의 내 교회가 늦게 도착해도 지금 읽는 주보를 유지하고 복귀 경로를 다시 계산한다.
        if (window.ChurchRegistry && m.defaultChurch && m.defaultChurch !== defaultChurch() && window.ChurchRegistry.setDefault(m.defaultChurch)) {
          CFG.CHURCH.defaultSlug = m.defaultChurch;
          CFG.CHURCH.visiting = CFG.CHURCH.slug !== m.defaultChurch;
          redraw = true;
        }
        if ([1, 2, 3].indexOf(Number(m.size)) >= 0 && Number(m.size) !== state.size) { state.size = Number(m.size); store('bb_size', String(state.size)); redraw = true; }
        if (/^(ko|en|es|zh)$/.test(m.lang) && m.lang !== preferredLang) {
          saveLang(m.lang);
          state.lang = displayLang(m.lang);
          window.ChurchAccount.repaint();
          redraw = true;
        }
        if (redraw) render();
      },
    });
  }

  /* ── 이벤트 ── */
  /* ── 언어 · 글씨 크기 · 화면 설정 (위쪽 버튼과 설정 창이 함께 씀) ── */
  var FLAGS = {"ko": "<svg class=\"flag\" width=\"26\" height=\"17\" viewBox=\"0 0 30 20\" aria-hidden=\"true\"><rect width=\"30\" height=\"20\" fill=\"#fff\"/><g transform=\"translate(15 10) rotate(33.7)\"><path d=\"M-5 0a5 5 0 0 1 10 0z\" fill=\"#cd2e3a\"/><path d=\"M-5 0a5 5 0 0 0 10 0z\" fill=\"#0047a0\"/><circle cx=\"-2.5\" r=\"2.5\" fill=\"#cd2e3a\"/><circle cx=\"2.5\" r=\"2.5\" fill=\"#0047a0\"/></g><g fill=\"#111\"><g transform=\"translate(6.3 4.3) rotate(-56.3)\"><rect x=\"-2.2\" y=\"-1.6\" width=\"4.4\" height=\".8\"/><rect x=\"-2.2\" y=\"-0.3\" width=\"4.4\" height=\".8\"/><rect x=\"-2.2\" y=\"1.0\" width=\"4.4\" height=\".8\"/></g><g transform=\"translate(23.7 15.7) rotate(-56.3)\"><rect x=\"-2.2\" y=\"-1.6\" width=\"1.9\" height=\".8\"/><rect x=\".3\" y=\"-1.6\" width=\"1.9\" height=\".8\"/><rect x=\"-2.2\" y=\"-0.3\" width=\"1.9\" height=\".8\"/><rect x=\".3\" y=\"-0.3\" width=\"1.9\" height=\".8\"/><rect x=\"-2.2\" y=\"1.0\" width=\"1.9\" height=\".8\"/><rect x=\".3\" y=\"1.0\" width=\"1.9\" height=\".8\"/></g><g transform=\"translate(23.7 4.3) rotate(56.3)\"><rect x=\"-2.2\" y=\"-1.6\" width=\"1.9\" height=\".8\"/><rect x=\".3\" y=\"-1.6\" width=\"1.9\" height=\".8\"/><rect x=\"-2.2\" y=\"-0.3\" width=\"4.4\" height=\".8\"/><rect x=\"-2.2\" y=\"1.0\" width=\"1.9\" height=\".8\"/><rect x=\".3\" y=\"1.0\" width=\"1.9\" height=\".8\"/></g><g transform=\"translate(6.3 15.7) rotate(56.3)\"><rect x=\"-2.2\" y=\"-1.6\" width=\"4.4\" height=\".8\"/><rect x=\"-2.2\" y=\"-0.3\" width=\"1.9\" height=\".8\"/><rect x=\".3\" y=\"-0.3\" width=\"1.9\" height=\".8\"/><rect x=\"-2.2\" y=\"1.0\" width=\"4.4\" height=\".8\"/></g></g></svg>", "en": "<svg class=\"flag\" width=\"26\" height=\"17\" viewBox=\"0 0 30 20\" aria-hidden=\"true\"><rect width=\"30\" height=\"20\" fill=\"#fff\"/><rect y=\"0.00\" width=\"30\" height=\"1.54\" fill=\"#b22234\"/><rect y=\"3.08\" width=\"30\" height=\"1.54\" fill=\"#b22234\"/><rect y=\"6.15\" width=\"30\" height=\"1.54\" fill=\"#b22234\"/><rect y=\"9.23\" width=\"30\" height=\"1.54\" fill=\"#b22234\"/><rect y=\"12.31\" width=\"30\" height=\"1.54\" fill=\"#b22234\"/><rect y=\"15.38\" width=\"30\" height=\"1.54\" fill=\"#b22234\"/><rect y=\"18.46\" width=\"30\" height=\"1.54\" fill=\"#b22234\"/><rect width=\"13\" height=\"10.77\" fill=\"#3c3b6e\"/><circle cx=\"1.6\" cy=\"1.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"4.0\" cy=\"1.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"6.4\" cy=\"1.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"8.8\" cy=\"1.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"11.2\" cy=\"1.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"2.8\" cy=\"3.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"5.2\" cy=\"3.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"7.6\" cy=\"3.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"10.0\" cy=\"3.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"1.6\" cy=\"5.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"4.0\" cy=\"5.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"6.4\" cy=\"5.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"8.8\" cy=\"5.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"11.2\" cy=\"5.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"2.8\" cy=\"7.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"5.2\" cy=\"7.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"7.6\" cy=\"7.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"10.0\" cy=\"7.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"1.6\" cy=\"9.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"4.0\" cy=\"9.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"6.4\" cy=\"9.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"8.8\" cy=\"9.4\" r=\".45\" fill=\"#fff\"/><circle cx=\"11.2\" cy=\"9.4\" r=\".45\" fill=\"#fff\"/></svg>", "es": "<svg class=\"flag\" width=\"26\" height=\"17\" viewBox=\"0 0 30 20\" aria-hidden=\"true\"><rect width=\"10\" height=\"20\" fill=\"#006847\"/><rect x=\"10\" width=\"10\" height=\"20\" fill=\"#fff\"/><rect x=\"20\" width=\"10\" height=\"20\" fill=\"#ce1126\"/><circle cx=\"15\" cy=\"10\" r=\"2.7\" fill=\"#8c5a2b\"/><path d=\"M12.6 11.4q2.4 2.2 4.8 0\" fill=\"none\" stroke=\"#2e7d32\" stroke-width=\".7\"/></svg>", "zh": "<svg class=\"flag\" width=\"26\" height=\"17\" viewBox=\"0 0 30 20\" aria-hidden=\"true\"><rect width=\"30\" height=\"20\" fill=\"#de2910\"/><path d=\"M5 2l.9 2.76h2.9L6.45 6.47l.9 2.76L5 7.52 2.65 9.23l.9-2.76L1.2 4.76h2.9z\" fill=\"#ffde00\"/><g fill=\"#ffde00\"><circle cx=\"10.5\" cy=\"2.2\" r=\".8\"/><circle cx=\"12.5\" cy=\"4.3\" r=\".8\"/><circle cx=\"12.5\" cy=\"7\" r=\".8\"/><circle cx=\"10.5\" cy=\"9.1\" r=\".8\"/></g></svg>"};
  function setLang(l) {
    state.lang = l; saveLang(l); store('bb_setup', '1');
    syncAccount({ lang: l });
    if (window.ChurchAccount) window.ChurchAccount.repaint();
    if (goWithLang()) return;   // 카톡 등 앱 안 브라우저: 주소를 실제로 바꿔 다시 열기
    render();
  }
  function setSize(n) {
    state.size = n; store('bb_size', String(n)); store('bb_hint', '1'); store('bb_setup', '1');
    syncAccount({ size: n });
    $('sizeHint').hidden = true;
    renderStatic(); measure();
    if (!$('setDialog').open) toast(T[state.lang].textSizeN[n - 1]);
  }
  function setTheme(m) {
    store('bb_theme', m);
    syncAccount({ theme: m });
    try { document.cookie = 'bb_theme=' + m + '; max-age=31536000; path=/; SameSite=Lax'; } catch (e) {}
    applyTheme(m); if ($('setDialog').open) renderSettings();
  }
  function renderSettings() {
    var L = T[state.lang], g = state.lang === 'ko' ? '가' : 'A';
    $('setClose').setAttribute('aria-label', L.close);
    $('setTitle').textContent = L.settings; $('setWelcome').textContent = L.welcome;
    $('setHLang').textContent = L.langLbl; $('setHSize').textContent = L.textSize; $('setHTheme').textContent = L.screenLbl;
    $('setDone').textContent = L.done;
    renderChurchSettings();
    $('setLangs').innerHTML = LANGS.map(function (l) { return '<button type="button" data-lang="' + l + '" lang="' + l + '" aria-pressed="' + (l === state.lang) + '">' + FLAGS[l] + '<span>' + LANG_NAME[l] + '</span></button>'; }).join('');
    $('setSizes').innerHTML = [1, 2, 3].map(function (n) { return '<button type="button" data-size="' + n + '" aria-pressed="' + (n === state.size) + '"><span class="sz" style="font-size:' + [18, 25, 33][n - 1] + 'px">' + g + '</span><span>' + esc(L.textSizeN[n - 1]) + '</span></button>'; }).join('');
    var tm = themeMode();
    $('setThemes').innerHTML = ['auto', 'light', 'dark'].map(function (m) { return '<button type="button" data-theme="' + m + '" aria-pressed="' + (m === tm) + '">' + ICONS[m === 'light' ? 'sun' : m === 'dark' ? 'moon' : 'auto'] + '<span>' + esc(L.themeShort[m]) + '</span></button>'; }).join('');
  }
  /* ── 내 교회(기본 교회) · 다른 교회 둘러보기 ── */
  function churchName(slug) {
    var c = (window.ChurchRegistry && window.ChurchRegistry.list().filter(function (x) { return x.slug === slug; })[0]) || {};
    var n = c.name || {};
    return n[state.lang] || n.en || n.ko || slug;
  }
  function activeChurches() { return window.ChurchRegistry ? window.ChurchRegistry.list().filter(function (x) { return x.status === 'active'; }) : []; }
  function defaultChurch() { return window.ChurchRegistry ? window.ChurchRegistry.getDefault() : 'lacc'; }
  function renderChurchSettings() {
    var box = $('setChurchBox'); if (!box) return;
    var list = activeChurches(), L = T[state.lang], def = defaultChurch();
    box.hidden = list.length < 2;
    if (box.hidden) return;
    $('setHChurch').textContent = L.myChurch + ' · ' + churchName(def);
    $('setChurchNote').textContent = L.myChurchNote;
    $('setChurches').innerHTML = list.map(function (c) { return '<button type="button" data-church-set="' + esc(c.slug) + '" aria-pressed="' + (c.slug === def) + '"><span>' + esc(churchName(c.slug)) + '</span></button>'; }).join('');
    $('setOtherSum').textContent = L.otherChurch;
    $('setOtherNote').textContent = L.otherNote;
    var pending = window.ChurchRegistry.list().filter(function (c) { return c.status === 'pending'; });
    var soon = { ko: '준비 중', en: 'Coming soon', es: 'Próximamente', zh: '即将开放' };
    $('setOthers').innerHTML = list.filter(function (c) { return c.slug !== CFG.CHURCH.slug; }).map(function (c) {
      return '<a href="?church=' + esc(c.slug) + '&amp;lang=' + esc(preferredLang) + '">' + esc(churchName(c.slug)) + '</a>';
    }).join('') + pending.map(function (c) {
      return '<span>' + esc(churchName(c.slug)) + ' · ' + soon[state.lang] + '</span>';
    }).join('');
  }
  function setMyChurch(slug) {
    if (!window.ChurchRegistry || !window.ChurchRegistry.setDefault(slug)) return;
    var saved = syncAccount({ defaultChurch: slug });
    toast(T[state.lang].mineSet);
    // 둘러보던 중이 아니면(=이 화면이 곧 내 교회) 바로 새 기본 교회로 연다. 둘러보는 중이면 그 화면은 그대로 둔다.
    if (!CFG.CHURCH.visiting && slug !== CFG.CHURCH.slug) {
      // 로그인 중에는 저장이 끝나기 전에 페이지를 떠나지 않는다. 오프라인에도 이동은 가능하다.
      var go = function () {
        if (defaultChurch() === slug) location.replace('?church=' + slug + '&lang=' + preferredLang);
      };
      if (!saved || !window.ChurchAccount.user()) go();
      else Promise.race([saved, new Promise(function (resolve) { setTimeout(resolve, 1500); })]).then(go);
      return;
    }
    CFG.CHURCH.visiting = slug !== CFG.CHURCH.slug; CFG.CHURCH.defaultSlug = slug;
    renderChurchSettings(); renderVisitBanner(); renderStatic();
  }
  function renderVisitBanner() {
    var b = $('visitBar'); if (!b) return;
    var v = !!(CFG.CHURCH && CFG.CHURCH.visiting);
    b.hidden = !v; if (!v) return;
    $('visitTxt').textContent = fmt(T[state.lang].visitingTpl, { c: churchName(CFG.CHURCH.slug) });
    var a = $('visitBack'); a.textContent = T[state.lang].backMine; a.href = '?church=' + CFG.CHURCH.defaultSlug + '&lang=' + preferredLang;
  }
  function openSettings(first) {
    var dialog = $('setDialog');
    $('setWelcome').hidden = !first;
    renderSettings();
    dialog.showModal();
    dialog.querySelector('.sheet-box').scrollTop = 0;
    if (!first && window.ChurchAccount) window.ChurchAccount.prepare();
  }
  $('setBtn').addEventListener('click', function () { openSettings(false); });
  // 둘러보기와 기본 교회 변경은 동시에 펼치지 않는다.
  var visit = $('setOtherSum').parentElement, mine = $('setHChurch').parentElement;
  visit.addEventListener('toggle', function () { if (visit.open) mine.open = false; });
  mine.addEventListener('toggle', function () { if (mine.open) visit.open = false; });
  // 일정: 더 보기/접기, 달력 날짜를 누르면 그날 일정으로 이동
  $('schedule').addEventListener('click', function (e) {
    var b = e.target.closest('.sd-toggle button'); if (!b) return;
    var open = $('schedule').classList.toggle('open');
    b.textContent = b.getAttribute(open ? 'data-less' : 'data-more');
  });
  $('miniCal').addEventListener('click', function (e) {
    var b = e.target.closest('[data-day]'); if (!b) return;
    var li = $('sd-' + b.getAttribute('data-day')); if (!li) return;
    if (li.classList.contains('sd-later') && !$('schedule').classList.contains('open')) { var tb = $('schedule').querySelector('.sd-toggle button'); if (tb) tb.click(); }
    li.scrollIntoView({ behavior: 'smooth', block: 'center' });
    li.classList.remove('flash'); void li.offsetWidth; li.classList.add('flash');
  });
  $('setClose').addEventListener('click', function () { $('setDialog').close(); });
  $('setDone').addEventListener('click', function () { $('setDialog').close(); });
  $('setDialog').addEventListener('close', function () {
    visit.open = mine.open = false;
    $('setBtn').focus({ preventScroll: true });
    store('bb_setup', '1'); store('bb_hint', '1');
  });
  $('setDialog').addEventListener('click', function (e) { if (e.target === $('setDialog')) $('setDialog').close(); });
  $('setLangs').addEventListener('click', function (e) { var b = e.target.closest('[data-lang]'); if (b) setLang(b.getAttribute('data-lang')); });
  $('setSizes').addEventListener('click', function (e) { var b = e.target.closest('[data-size]'); if (b) { setSize(Number(b.getAttribute('data-size'))); } });
  $('setChurches').addEventListener('click', function (e) { var b = e.target.closest('[data-church-set]'); if (b) setMyChurch(b.getAttribute('data-church-set')); });
  $('setThemes').addEventListener('click', function (e) { var b = e.target.closest('[data-theme]'); if (b) setTheme(b.getAttribute('data-theme')); });
  document.querySelectorAll('#langSeg button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
  });
  document.querySelectorAll('#sizeSeg button').forEach(function (bt) {
    bt.addEventListener('click', function () { setSize(Number(bt.getAttribute('data-size'))); });
  });
  // 처음 방문한 분께만 설정 창을 한 번 열어 언어와 글씨 크기를 고르게 함 (예전 안내를 이미 본 분은 제외)
  if (!store('bb_setup') && !store('bb_hint')) setTimeout(function () {
    if (!$('setDialog').open && !store('bb_setup') && !(CFG.CHURCH && CFG.CHURCH.visiting)) openSettings(true);
  }, 700);
  $('sizeHintClose').addEventListener('click', function () { $('sizeHint').hidden = true; store('bb_hint', '1'); });
  $('memoryAppLink').addEventListener('click', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; try { sessionStorage.setItem('bb_memSpot', String(Math.round(this.getBoundingClientRect().top))); } catch (x) {} });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { try { sessionStorage.removeItem('bb_memSpot'); } catch (x) {} } });
  $('prevWeek').addEventListener('click', function () { var i = state.weeks.indexOf(state.week); if (i < state.weeks.length - 1) load(state.weeks[i + 1]); });
  $('nextWeek').addEventListener('click', function () { var i = state.weeks.indexOf(state.week); if (i > 0) load(state.weeks[i - 1]); });
  // 대강당 스크린용 발표 화면 (새 창): 한국어 → 스페인어 → 영어
  $('presentBtn').addEventListener('click', function () {
    var p = new URLSearchParams(); if (state.week) p.set('week', state.week); p.set('which', 'this'); p.set('lang', state.lang); p.set('church', (CFG.CHURCH && CFG.CHURCH.slug) || 'lacc');
    var w = window.open('present.html?' + p.toString(), 'lacc-present');
    if (!w) location.href = 'present.html?' + p.toString();
  });
  // 처음 들어왔을 때만 '스크린에 띄우기' 말풍선을 잠깐 보임(한 번 보면 숨김). 꾹 누르면 다시 보임.
  var presentBubbleT = 0;
  function showPresentBubble(ms) { var b = $('presentBubble'); b.hidden = false; clearTimeout(presentBubbleT); presentBubbleT = setTimeout(function () { b.hidden = true; }, ms || 4500); }
  var presentTipTried = false;
  window.__maybeShowPresentTip = function () {
    if (presentTipTried || $('presentBtn').hidden || $('sec-memory').hidden || store('bb_presentTip')) return;
    presentTipTried = true; setTimeout(function () { store('bb_presentTip', '1'); showPresentBubble(5000); }, 600);
  };
  (function () {
    var btn = $('presentBtn'), lp = 0, longAt = 0;
    function start() { if (lp) return; lp = setTimeout(function () { longAt = Date.now(); showPresentBubble(4500); }, 500); }
    function stop() { clearTimeout(lp); lp = 0; }
    btn.addEventListener('touchstart', start, { passive: true });
    btn.addEventListener('mousedown', start);
    ['touchend', 'touchmove', 'touchcancel', 'mouseup', 'mouseleave'].forEach(function (ev) { btn.addEventListener(ev, stop, { passive: true }); });
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    // 꾹 눌러 설명을 본 경우에는 발표 화면을 열지 않음
    btn.addEventListener('click', function (e) { if (longAt && Date.now() - longAt < 1500) { longAt = 0; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  })();
  $('practiceBtn').addEventListener('click', function () { state.practice = !state.practice; renderVerse(state.memText || ''); });
  $('memoryText').addEventListener('click', function (e) { if (e.target.classList.contains('h')) e.target.classList.remove('h'); });
  $('memoryText').addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('h')) { e.preventDefault(); e.target.classList.remove('h'); } });
  $('serveSearch').addEventListener('input', filterServe);
  $('bibleHome').addEventListener('click', function () { store('bb_biblehome', '1'); setTimeout(function () { $('bibleHome').hidden = true; }, 500); });
  $('serveMore').addEventListener('click', function () { state.serveAll = !state.serveAll; filterServe(); });
  $('myServe').addEventListener('click', function (e) {
    var b = e.target.closest('[data-my]'); if (!b) return;
    if (b.getAttribute('data-my') === 'save') { store('bb_myname', $('serveSearch').value.trim()); $('serveSearch').value = ''; }
    else { try { localStorage.removeItem('bb_myname'); } catch (x) {} $('serveSearch').focus(); }
    render();
  });
  $('serveTabs').addEventListener('click', function (e) { var b = e.target.closest('[data-sweek]'); if (b) { state.serveWeek = b.getAttribute('data-sweek'); render(); } });
  $('readings').addEventListener('click', function (e) {
    var bt = e.target.closest('button.r-link');
    if (bt) openReader(bt.getAttribute('data-day'), bt.getAttribute('data-refs'));
  });
  $('readerClose').addEventListener('click', function () { $('readerDialog').close(); });
  function openChapter(i) {
    var all = $('readerBody').querySelectorAll('details.rc');
    all.forEach(function (d, k) { d.open = k === i; });
    var d = all[i];
    if (d) setTimeout(function () { d.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 30);
  }
  $('readerBody').addEventListener('click', function (e) {
    var sm = e.target.closest('details.rc > summary');
    if (sm) {
      e.preventDefault();
      var d = sm.parentElement, i = Number(d.getAttribute('data-i'));
      if (d.open) d.open = false; else openChapter(i);
      return;
    }
    var nx = e.target.closest('.rc-next');
    if (nx) { openChapter(Number(nx.getAttribute('data-next'))); return; }
    var fd = e.target.closest('.rc-fold');
    if (fd) { var dd = $('readerBody').querySelectorAll('details.rc')[Number(fd.getAttribute('data-fold'))]; dd.open = false; dd.scrollIntoView({ block: 'nearest' }); }
  });
  $('readerDialog').addEventListener('click', function (e) { if (e.target === $('readerDialog')) $('readerDialog').close(); });
  $('readings').addEventListener('click', function (e) {
    var d = e.target.closest('[data-rday]');
    if (d) { state.readDay = Number(d.getAttribute('data-rday')); render(); return; }
    var c = e.target.closest('[data-rchk]');
    if (c) toggleRead(state.readCur, state.readCur.refs[Number(c.getAttribute('data-ri'))], c.getAttribute('data-rchk'), c.getAttribute('aria-pressed') !== 'true');
  });
  $('themeBtn').addEventListener('click', function () {
    var next = { auto: 'light', light: 'dark', dark: 'auto' }[themeMode()];
    setTheme(next);
    toast(T[state.lang].themeN[next]);
  });
  if (window.matchMedia) { var mq = matchMedia('(prefers-color-scheme: dark)'); if (mq.addEventListener) mq.addEventListener('change', function () { applyTheme(themeMode()); }); }
  $('shareBtn').addEventListener('click', function () {
    var url = shareUrl();
    var title = document.title;
    if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast(t('copied')); }, function () { prompt('URL', url); });
  });
  $('qrBtn').addEventListener('click', function () {
    var url = shareUrl();
    $('qrUrl').textContent = url;
    var box = $('qrCode');
    var draw = function () { box.innerHTML = ''; new window.QRCode(box, { text: url, width: 440, height: 440, correctLevel: window.QRCode.CorrectLevel.M }); };
    if (window.QRCode) draw();
    else {
      var s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
      s.onload = draw; document.head.appendChild(s);
    }
    $('qrDialog').showModal();
  });
  $('qrClose').addEventListener('click', function () { $('qrDialog').close(); });
  window.addEventListener('resize', measure);
  /* ── 다시 열었을 때 자동 새로고침 ──
   * 홈 화면 앱은 닫아도 메모리에 남아 있다가 그대로 다시 보여서, 바뀐 내용이 안 보일 수 있습니다.
   * 앱으로 돌아올 때마다 ① 사이트 파일이 바뀌었는지 확인해 바뀌었으면 페이지를 다시 불러오고
   * ② 소식지·영상 데이터는 항상 새로 가져옵니다. */
  var APP_FILES = ['index.html', 'app.js', 'live-preview.js', 'styles.css', 'lacc-parser.js', 'sf-memory.js', 'bible.js', 'mcheyne.js', 'memory-data.js'];
  var fileSigs = null, lastResume = Date.now();
  function readSigs() {
    return Promise.all(APP_FILES.map(function (f) {
      return fetch(f + '?v=' + Date.now(), { method: 'HEAD', cache: 'no-store' }).then(function (r) {
        return r.ok ? (r.headers.get('etag') || r.headers.get('last-modified') || '') : '';
      }).catch(function () { return ''; });
    })).then(function (a) { return a.join('|'); });
  }
  function checkForNewVersion() {
    return readSigs().then(function (sig) {
      if (!sig.replace(/\|/g, '')) return false;            // 오프라인 등
      if (fileSigs === null) { fileSigs = sig; return false; }
      if (sig !== fileSigs) { store('bb_updated', '1'); location.reload(); return true; }
      return false;
    });
  }
  function onResume() {
    if (document.hidden) return;
    var away = Date.now() - lastResume; lastResume = Date.now();
    // 파일 확인이 늦어져도 소식지 조회는 바로 시작합니다
    checkForNewVersion();
    if (state.failed) load(state.failedWeek);
    else if (!state.week || state.weeks[0] === state.week || away > 6 * 3600 * 1000) load('');
    loadVideos();
  }
  // 아직 실패로 정해지기 전(끊긴 요청을 기다리는 중)에 다시 연결돼도 새로 요청합니다
  window.addEventListener('online', function () { if (state.checking) load(state.wanted); else if (state.failed) load(state.failedWeek); });
  window.addEventListener('offline', function () { if (state.failed) render(); });
  document.addEventListener('visibilitychange', onResume);
  window.addEventListener('pageshow', function (e) { if (e.persisted) onResume(); });
  window.addEventListener('focus', function () { if (Date.now() - lastResume > 60000) onResume(); });
  setTimeout(function () { readSigs().then(function (s) { fileSigs = s; }); }, 1500);
  if (store('bb_updated')) { store('bb_updated', ''); try { localStorage.removeItem('bb_updated'); } catch (e) {} setTimeout(function () { toast(t('updatedReload')); }, 600); }

  /* ── 홈 화면에 추가 ── */
  var deferredPrompt = null;
  var UA = navigator.userAgent || '';
  var isIOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  var isKakao = /KAKAOTALK/i.test(UA);
  var isInApp = isKakao || /FBAN|FBAV|Instagram|Line\/|NAVER\(inapp|DaumApps|Band\//i.test(UA);
  /* 카톡 등 앱 안 브라우저는 주소를 조용히 바꾸면(replaceState) 새 주소를 모릅니다.
   * 「다른 브라우저로 열기」에 언어가 따라가도록, 주소의 lang이 지금 언어와 다르면 그 주소로 실제로 다시 엽니다. */
  function goWithLang() {
    if (!isInApp) return false;
    var p = new URLSearchParams(location.search);
    if (p.get('lang') === preferredLang) return false;
    p.set('lang', preferredLang); p.delete('source');
    location.replace(location.pathname + '?' + p.toString() + location.hash);
    return true;
  }
  function isStandalone() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function updateInstallBtn() { $('installBtn').hidden = isStandalone(); }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredPrompt = e; updateInstallBtn(); });
  window.addEventListener('appinstalled', function () { deferredPrompt = null; $('installBtn').hidden = true; toast(t('installed')); });
  function showGuide(kind) {
    var L = T[state.lang];
    $('insTitle').textContent = L[kind + 'Title'];
    $('insSteps').innerHTML = L[kind + 'Steps'].map(function (s) {
      return '<li>' + s.replace('{share}', '<span class="ins-ico">' + ICONS.iosShare + '</span>').replace('{menu}', '<span class="ins-ico">' + ICONS.pageMenu + '</span>') + '</li>';
    }).join('');
    $('installDialog').showModal();
  }
  $('installBtn').addEventListener('click', function () {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () { deferredPrompt = null; }).catch(function () {});
      return;
    }
    if (isKakao) { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href.split('#')[0]); setTimeout(function () { showGuide('inapp'); }, 800); return; }
    if (isInApp) { showGuide('inapp'); return; }
    showGuide(isIOS ? 'ios' : 'and');
  });
  $('insClose').addEventListener('click', function () { $('installDialog').close(); });
  updateInstallBtn();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) { if (reg && reg.update) reg.update(); }).catch(function () {});
    });
  }

  if (goWithLang()) return;
  mountAccount();
  renderStatic();
  load(state.week);
  loadVideos();
  loadPlan();
  loadMem();
})();
