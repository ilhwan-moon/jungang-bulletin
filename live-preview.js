// 방송 여부는 교회별 서버만 판단한다. 주보의 videos.json·날짜·제목으로 추정하지 않는다.
(function () {
  'use strict';
  const channels = {
    lacc: ['jbchlacentral', 'UC3g04WOzL8r_g45tASh3xFw'],
    sf: ['jbchsf', 'UC20Oc6YQ0tNgH0uxNyBi1vQ'],
    corona: ['jbchcorona', 'UCTd213XEf0s-cL6CpZXDoAQ']
  };
  let api;
  function playerAPI() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (!api) api = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timeout = setTimeout(fail, 10000);
      function fail() {
        clearTimeout(timeout);
        script.remove();
        api = null;
        reject(new Error('Player unavailable'));
      }
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timeout);
        resolve(window.YT);
      };
      script.onerror = fail;
      script.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(script);
    });
    return api;
  }

  window.mountLivePreview = function (box, cfg, channelURL, lang, title) {
    const slug = cfg.CHURCH && cfg.CHURCH.slug;
    const channel = channels[slug];
    if (!channel || channelURL !== 'https://www.youtube.com/@' + channel[0] || !cfg.API_URL) return;
    const screen = box.querySelector('.yt-screen');
    const image = box.querySelector('.yt-cover');
    const slot = box.querySelector('.yt-slot');
    const link = box.querySelector('.yt-external');
    const play = box.querySelector('button');
    const endpoint = new URL(cfg.API_URL);
    endpoint.searchParams.set('live', slug);
    let player, current, timer, poll, expiry, request, observer, ended;
    let disposed = false, visible = !window.IntersectionObserver;
    const seen = { screen: visible, box: visible };
    // 설교 영상이 없는 주에는 화면이 접혀 있어 칸 전체가 보이는지로 방송을 확인한다.
    const folded = () => !!box.classList && box.classList.contains('no-video') && !box.classList.contains('on-air');
    const air = on => { if (box.classList) box.classList.toggle('on-air', on); };
    function fits() {
      const rect = (folded() ? box : screen).getBoundingClientRect();
      return rect.width >= 200 && (folded() ? rect.width * 9 / 16 : rect.height) >= 200;
    }

    function fallback() {
      clearTimeout(timer);
      clearTimeout(expiry);
      current = null;
      if (player) player.destroy();
      player = null;
      slot.replaceChildren();
      slot.hidden = link.hidden = play.hidden = true;
      image.hidden = false;
    }

    function mount(id) {
      fallback();
      const session = current = { id };
      function fail() {
        if (current === session) fallback();
      }
      function blocked() {
        if (current !== session) return;
        clearTimeout(timer);
        play.hidden = false;
      }
      function start() {
        if (current !== session) return;
        clearTimeout(timer);
        timer = setTimeout(fail, 12000);
        player.mute();
        player.playVideo();
      }
      playerAPI().then(YT => {
        if (current !== session) return;
        const host = document.createElement('div');
        slot.appendChild(host);
        timer = setTimeout(fail, 12000);
        player = new YT.Player(host, {
          width: '100%', height: '100%', videoId: id,
          playerVars: { playsinline: 1, origin: location.origin, hl: lang, rel: 0 },
          events: {
            onReady() {
              if (current !== session) return;
              if (!fits()) return fail();
              player.getIframe().title = title;
              image.hidden = true;
              slot.hidden = link.hidden = false;
              play.onclick = start;
              if (observer && visible) start();
              else blocked();
            },
            onAutoplayBlocked: blocked,
            onError: fail,
            onStateChange(event) {
              if (current !== session) return;
              const state = event.data;
              if (state === YT.PlayerState.ENDED) {
                ended = id;
                fallback();
                air(false);
              } else if (state === YT.PlayerState.BUFFERING) {
                clearTimeout(timer);
                timer = setTimeout(fail, 12000);
              } else if (state === YT.PlayerState.PLAYING || state === YT.PlayerState.PAUSED) {
                clearTimeout(timer);
                if (state === YT.PlayerState.PLAYING) play.hidden = true;
              }
            }
          }
        });
      }).catch(fail);
    }

    async function check() {
      let retry = false;
      const controller = request = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch(endpoint.href, { cache: 'no-store', signal: controller.signal });
        const data = response.ok && await response.json();
        if (request !== controller) return;
        // 다른 방문자가 갱신 중일 때만 기존 만료 시한을 그대로 두고 곧 다시 조회한다.
        if (data && data.checking === true && data.church === slug && data.channelId === channel[1]) {
          retry = true;
          return;
        }
        const age = Date.now() - data.checkedAt;
        if (!data || data.live !== true || data.church !== slug || data.channelId !== channel[1]
          || typeof data.videoId !== 'string' || !/^[\w-]{11}$/.test(data.videoId) || data.videoId === ended
          || !Number.isSafeInteger(data.checkedAt) || age < -5000 || age >= 45000) {
          fallback();
          air(false);
        } else {
          if (folded()) {
            // 접힌 칸을 먼저 펴고, 방송 화면이 절반 넘게 보일 때만 재생을 시작한다.
            air(true);
            if (observer) visible = seen.screen;
            if (!visible) return stop();
          }
          if (!current || current.id !== data.videoId) mount(data.videoId);
          clearTimeout(expiry);
          expiry = setTimeout(fallback, 60000 - age);
        }
      } catch (_) {
        if (request === controller) {
          fallback();
          air(false);
        }
      } finally {
        clearTimeout(timeout);
        if (request === controller) {
          request = null;
          poll = setTimeout(check, retry ? 3000 : current ? 25000 : 90000);
        }
      }
    }
    function stop() {
      clearTimeout(poll);
      if (request) request.abort();
      request = null;
      fallback();
    }
    function refresh() {
      stop();
      if (!disposed && visible && fits() && !document.hidden && navigator.onLine !== false) check();
    }
    if (window.IntersectionObserver) {
      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          seen[entry.target === box ? 'box' : 'screen'] = entry.isIntersecting && entry.intersectionRatio >= 0.51;
        });
        const now = folded() ? seen.box : seen.screen;
        // 재생 중에 칸 전체의 비율만 바뀐 알림으로는 다시 시작하지 않는다.
        if (now === visible && entries.every(entry => entry.target === box)) return;
        visible = now;
        refresh();
      }, { threshold: 0.51 });
      observer.observe(screen);
      observer.observe(box);
    } else refresh();
    let sized = fits();
    function resize() {
      if (sized === fits()) return;
      sized = !sized;
      refresh();
    }
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('offline', stop);
    window.addEventListener('online', refresh);
    return function dispose() {
      disposed = true;
      if (observer) observer.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('offline', stop);
      window.removeEventListener('online', refresh);
      stop();
    };
  };
})();
