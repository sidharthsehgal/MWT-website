/*
 * MyWunderTale website script, shared by every page. Loaded with `defer`.
 *
 * 1. Cookie consent. Google Analytics is NOT loaded until the visitor accepts.
 *    A Global Privacy Control or Do Not Track signal counts as declining (no
 *    banner), but the visitor can still accept in "Cookie preferences".
 *    Declining later stops analytics and deletes the GA cookies.
 * 2. Store links carry a campaign tag (source + placement) for store consoles.
 * 3. The "Listen" sample player on the home page.
 * 4. Engagement events (sections, scroll, time, FAQ, clicks), sent only when
 *    analytics is on. Keep the Privacy Policy's "Website visits" section
 *    (_legal/privacy-website.html) in step with anything collected here.
 */
(function () {
  'use strict';

  var GA_ID = 'G-QG8J2DYLYN';
  var CONSENT_KEY = 'mwt_cookie_consent';
  var gaLoaded = false;

  function readStore(kind, key) {
    try { return window[kind].getItem(key); } catch (e) { return null; }
  }

  function writeStore(kind, key, value) {
    try { window[kind].setItem(key, value); } catch (e) { }
  }

  function privacySignal() {
    return navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1';
  }

  function analyticsOn() {
    return readStore('localStorage', CONSENT_KEY) === 'granted';
  }

  // ---------- 1. Consent and Google Analytics ----------
  function loadAnalytics() {
    window['ga-disable-' + GA_ID] = false;
    if (gaLoaded) {
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted'
    });
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(script);
  }

  function clearGaCookies() {
    var cookies = document.cookie ? document.cookie.split(';') : [];
    var parts = location.hostname.split('.');
    var root = parts.length >= 2 ? '.' + parts.slice(-2).join('.') : '';
    cookies.forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name === '_ga' || name.indexOf('_ga_') === 0 || name === '_gid' || name === '_gat') {
        var expired = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax';
        document.cookie = expired;
        if (root) document.cookie = expired + '; domain=' + root;
      }
    });
  }

  function sendEvent(name, params) {
    if (gaLoaded && analyticsOn() && typeof window.gtag === 'function') {
      window.gtag('event', name, params || {});
    }
  }

  var banner = document.getElementById('cookie-banner');
  var acceptBtn = document.getElementById('cookie-accept');
  var declineBtn = document.getElementById('cookie-decline');
  var lastFocus = null;

  function showBanner(fromPreferences) {
    if (!banner) return;
    var note = banner.querySelector('[data-signal-note]');
    if (note) note.hidden = !privacySignal();
    banner.hidden = false;
    if (fromPreferences && acceptBtn) {
      lastFocus = document.activeElement;
      acceptBtn.focus();
    }
  }

  function hideBanner() {
    if (!banner) return;
    banner.hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    lastFocus = null;
  }

  function choose(choice) {
    writeStore('localStorage', CONSENT_KEY, choice);
    if (choice === 'granted') {
      loadAnalytics();
      sendEvent('cookie_consent_granted', { page_path: location.pathname });
    } else {
      window['ga-disable-' + GA_ID] = true;
      if (gaLoaded) window.gtag('consent', 'update', { analytics_storage: 'denied' });
      clearGaCookies();
    }
    hideBanner();
  }

  var saved = readStore('localStorage', CONSENT_KEY);
  if (saved === 'granted') {
    loadAnalytics();
  } else if (saved !== 'denied' && !privacySignal()) {
    showBanner(false);
  }
  if (acceptBtn) acceptBtn.addEventListener('click', function () { choose('granted'); });
  if (declineBtn) declineBtn.addEventListener('click', function () { choose('denied'); });
  if (banner) {
    banner.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && readStore('localStorage', CONSENT_KEY)) hideBanner();
    });
  }

  // ---------- 2. Traffic source and store-link tagging ----------
  var params = new URLSearchParams(location.search);
  var refHost = 'direct';
  if (document.referrer) {
    try {
      var ref = new URL(document.referrer);
      refHost = ref.hostname === location.hostname ? 'internal' : ref.hostname.replace(/^www\./, '');
    } catch (e) { refHost = 'external'; }
  }
  var utmSource = params.get('utm_source') || params.get('ref') || '';
  var utmMedium = params.get('utm_medium') || '';
  var utmCampaign = params.get('utm_campaign') || '';
  if (!readStore('sessionStorage', 'mwt_source')) {
    writeStore('sessionStorage', 'mwt_source', utmSource || (refHost !== 'internal' ? refHost : 'direct'));
    writeStore('sessionStorage', 'mwt_medium', utmMedium || (refHost !== 'direct' && refHost !== 'internal' ? 'referral' : 'none'));
    writeStore('sessionStorage', 'mwt_campaign', utmCampaign || 'organic_web');
    writeStore('sessionStorage', 'mwt_landing', location.pathname);
  }
  var source = readStore('sessionStorage', 'mwt_source') || utmSource || refHost;
  var medium = readStore('sessionStorage', 'mwt_medium') || utmMedium || 'none';
  var campaign = readStore('sessionStorage', 'mwt_campaign') || utmCampaign || 'organic_web';

  function token(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 40) || 'web';
  }

  function tagStoreLink(link) {
    var store = link.getAttribute('data-store');
    var placement = link.getAttribute('data-placement') || 'page';
    try {
      var u = new URL(link.href);
      if (store === 'google_play') {
        u.searchParams.set('referrer',
          'utm_source=' + encodeURIComponent(token(source === 'direct' ? 'mywundertale_web' : source)) +
          '&utm_medium=' + encodeURIComponent(token(medium === 'none' ? 'website' : medium)) +
          '&utm_campaign=' + encodeURIComponent(token(campaign)) +
          '&utm_content=' + encodeURIComponent(token(placement)));
      } else if (store === 'app_store') {
        u.searchParams.set('ct', token(source + '_' + placement));
        u.searchParams.set('mt', '8');
      }
      link.href = u.toString();
    } catch (e) { }
  }
  document.querySelectorAll('a[data-store]').forEach(tagStoreLink);

  // On phones, list the visitor's own store first wherever both are shown.
  var ua = navigator.userAgent || '';
  var isAndroid = /Android/i.test(ua);
  var isApple = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  if (isAndroid || isApple) {
    document.querySelectorAll('.stores').forEach(function (group) {
      var mine = group.querySelector('[data-store="' + (isAndroid ? 'google_play' : 'app_store') + '"]');
      if (mine && mine !== group.firstElementChild) group.insertBefore(mine, group.firstElementChild);
    });
  }

  // "Get the app" buttons: straight to the visitor's store on phones; on
  // computers, a panel with both stores and a QR code (falls back to the
  // hero's store buttons where <dialog> isn't supported).
  var STORE_URLS = {
    app_store: 'https://apps.apple.com/us/app/mywundertale/id6794829972',
    google_play: 'https://play.google.com/store/apps/details?id=com.attainailabs.mywundertale'
  };
  var panel = document.querySelector('.get-panel');
  document.querySelectorAll('[data-get-app]').forEach(function (link) {
    if (isAndroid || isApple) {
      var store = isAndroid ? 'google_play' : 'app_store';
      link.href = STORE_URLS[store];
      link.setAttribute('data-store', store);
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener');
      tagStoreLink(link);
    } else if (panel && typeof panel.showModal === 'function') {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        panel.showModal();
        sendEvent('get_app_panel', { placement: link.getAttribute('data-placement') || 'page' });
      });
    }
  });
  if (panel) {
    var closeBtn = panel.querySelector('.get-close');
    if (closeBtn) closeBtn.addEventListener('click', function () { panel.close(); });
    panel.addEventListener('click', function (e) { if (e.target === panel) panel.close(); });
  }

  // Sticky store bar on phones: shown once the hero is out of view, hidden
  // again near the final call to action and while the cookie banner is open.
  var getBar = document.querySelector('.get-bar');
  var heroVisible = true;
  var ctaVisible = false;
  function updateBar() {
    if (!getBar) return;
    var bannerOpen = banner && !banner.hidden;
    getBar.classList.toggle('is-visible', !heroVisible && !ctaVisible && !bannerOpen);
  }
  if (getBar && 'IntersectionObserver' in window) {
    getBar.hidden = false;
    var hero = document.querySelector('.hero');
    var finalCta = document.querySelector('.cta');
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.target === hero) heroVisible = entry.isIntersecting;
        if (entry.target === finalCta) ctaVisible = entry.isIntersecting;
      });
      updateBar();
    }).observe(hero);
    if (finalCta) {
      new IntersectionObserver(function (entries) {
        ctaVisible = entries[0].isIntersecting;
        updateBar();
      }).observe(finalCta);
    }
  }
  if (banner && 'MutationObserver' in window) {
    new MutationObserver(updateBar).observe(banner, { attributes: true, attributeFilter: ['hidden'] });
  }

  // Transcript and comparison table start collapsed on phones (open on wide
  // screens, where their summary is just a heading).
  if (window.matchMedia && window.matchMedia('(max-width: 900px)').matches) {
    document.querySelectorAll('details[data-open-wide]').forEach(function (d) { d.open = false; });
  }

  // Demo-only controls of the sample player: a tap shows a tip next to the
  // control until the next tap anywhere. No timer.
  var demoTip = document.querySelector('.demo-tip');
  if (demoTip) {
    document.addEventListener('click', function (e) {
      var demo = e.target.closest ? e.target.closest('[data-demo]') : null;
      if (!demo) { demoTip.hidden = true; return; }
      var host = demoTip.offsetParent || demoTip.parentNode;
      demoTip.hidden = false;
      var h = host.getBoundingClientRect();
      var r = demo.getBoundingClientRect();
      var half = demoTip.offsetWidth / 2 + 6;
      var x = Math.min(Math.max(r.left + r.width / 2 - h.left, half), h.width - half);
      demoTip.style.left = x + 'px';
      demoTip.style.top = (r.top - h.top) + 'px';
    });
  }

  // ---------- Mobile menu (hamburger) ----------
  var menuBtn = document.querySelector('.menu-btn');
  var menu = document.getElementById('site-menu');
  var menuHeader = menuBtn && menuBtn.closest('.site-header');
  if (menuBtn && menu && menuHeader) {
    var setMenu = function (open, returnFocus) {
      menuHeader.classList.toggle('menu-open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (!open && returnFocus) menuBtn.focus();
    };
    var menuIsOpen = function () { return menuHeader.classList.contains('menu-open'); };
    menuBtn.addEventListener('click', function () { setMenu(!menuIsOpen()); });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuIsOpen()) setMenu(false, true);
    });
    document.addEventListener('click', function (e) {
      if (menuIsOpen() && !menuHeader.contains(e.target)) setMenu(false);
    });
    var wide = window.matchMedia('(min-width: 901px)');
    var closeIfWide = function () { if (wide.matches) setMenu(false); };
    if (wide.addEventListener) wide.addEventListener('change', closeIfWide);
    else if (wide.addListener) wide.addListener(closeIfWide);
  }

  // ---------- Scroll reveal ----------
  // Blocks below the first screen fade up as they scroll into view. Anything
  // already on screen at load is left alone, so nothing flashes.
  var revealSelector = '.section-head, .steps, .split, .promise, .shelf, .library-points, ' +
    '.controls-media, .controls-copy, .tier, .fine-print, .faq, .cta-inner';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealDone = function (e) {
      if (e.target !== e.currentTarget || e.propertyName !== 'opacity') return;
      // Hand the element back its own transitions (hover effects and so on).
      e.target.classList.remove('reveal', 'is-in');
      e.target.style.removeProperty('--reveal-delay');
      e.target.removeEventListener('transitionend', revealDone);
    };
    var revealer = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.style.setProperty('--reveal-delay', (Math.min(n++, 3) * 0.09) + 's');
        el.addEventListener('transitionend', revealDone);
        el.classList.add('is-in');
        revealer.unobserve(el);
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll(revealSelector).forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add('reveal');
      revealer.observe(el);
    });
  }

  // ---------- 3. Story sample player ----------
  var player = document.querySelector('[data-sample]');
  if (player) {
    var base = player.getAttribute('data-sample');
    var playBtn = player.querySelector('.sp-play');
    var playLabel = player.querySelector('.sp-play-label');
    var bar = player.querySelector('.sp-bar span');
    var timeLeft = player.querySelector('.sp-time-left');
    var line = player.querySelector('.sp-line');
    var endCard = player.querySelector('.sp-end');
    var replayBtn = player.querySelector('.sp-replay');
    var status = player.querySelector('.sp-status');
    var transcript = document.querySelectorAll('[data-s]');
    var audio = null;
    // Sentence times live in the markup (data-start on each transcript
    // sentence), written by the app repo's build_landing_page_sample.py, so
    // the player needs no extra request and also works from a local file.
    var timings = {
      duration: Number(player.getAttribute('data-duration')) || 0,
      narrationEnd: Number(player.getAttribute('data-narration-end')) || Infinity,
      sentences: Array.prototype.map.call(transcript, function (el) {
        return { start: Number(el.getAttribute('data-start')) || 0, text: el.textContent.replace(/\s+/g, ' ').trim() };
      })
    };
    var current = -1;
    var completed = false;

    // The app's wording for time left: "< 1 min left" under a minute.
    var minutesLeft = function (s) {
      var m = Math.round(Math.max(0, s) / 60);
      return m <= 1 ? '< 1 min left' : m + ' min left';
    };

    var setPlaying = function (playing) {
      player.classList.toggle('is-playing', playing);
      playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      playBtn.setAttribute('aria-label', playing ? 'Pause story sample' : 'Play story sample');
      if (playLabel) playLabel.textContent = playing ? 'Pause' : 'Play';
    };

    var highlight = function (index) {
      if (index === current) return;
      current = index;
      transcript.forEach(function (el) {
        el.classList.toggle('is-current', Number(el.getAttribute('data-s')) === index);
      });
      if (line && index >= 0) line.textContent = timings.sentences[index].text;
    };

    var tick = function () {
      if (!audio) return;
      var t = audio.currentTime;
      var d = audio.duration || timings.duration;
      bar.style.width = Math.min(100, (t / d) * 100) + '%';
      timeLeft.textContent = minutesLeft(d - t);
      var index = -1;
      timings.sentences.forEach(function (s, i) { if (t >= s.start) index = i; });
      highlight(t > timings.narrationEnd + 0.2 ? -1 : index);
    };

    var showEnd = function (show) {
      endCard.hidden = !show;
      player.classList.toggle('is-ended', show);
      if (show && status) status.textContent = 'Sample finished. Hear the rest of the story in the app.';
    };

    var start = function () {
      showEnd(false);
      player.classList.add('has-played');
      audio.play().then(function () { setPlaying(true); }).catch(function () {
        setPlaying(false);
        if (status) status.textContent = 'The sample could not play. Please try again.';
      });
    };

    // Created on the first tap (nothing downloads before), and played in the
    // same tap so Safari treats it as user-started playback.
    var load = function () {
      if (audio) return;
      audio = new Audio(base + '.m4a');
      audio.preload = 'auto';
      audio.addEventListener('timeupdate', tick);
      audio.addEventListener('pause', function () { setPlaying(false); });
      audio.addEventListener('error', function () {
        setPlaying(false);
        if (status) status.textContent = 'The sample could not load. Please check your connection and try again.';
      });
      audio.addEventListener('ended', function () {
        setPlaying(false);
        highlight(-1);
        showEnd(true);
        if (!completed) { completed = true; sendEvent('sample_complete', { sample: 'fridge_magnet' }); }
      });
    };

    var play = function (via) {
      load();
      if (audio.ended) audio.currentTime = 0;
      if (audio.currentTime === 0) sendEvent('sample_play', { sample: 'fridge_magnet', via: via });
      start();
    };
    playBtn.addEventListener('click', function () {
      if (audio && !audio.paused) { audio.pause(); return; }
      play('player');
    });
    // "Hear a sample" link (phones): scroll to the player and start it in
    // the same tap, unless it is already playing.
    document.querySelectorAll('[data-play-sample]').forEach(function (link) {
      link.addEventListener('click', function () {
        if (!audio || audio.paused) play('link');
      });
    });
    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        audio.currentTime = 0;
        sendEvent('sample_play', { sample: 'fridge_magnet', replay: true });
        start();
        playBtn.focus();
      });
    }
  }

  // ---------- 4. Engagement events (only sent when analytics is on) ----------
  var engagedMs = 0;
  var lastActive = document.hidden ? null : Date.now();
  var currentSection = 'top';
  var lastViewedSection = 'top';
  var dwell = {};
  var maxScroll = 0;

  function syncTimer() {
    var now = Date.now();
    if (lastActive !== null) {
      engagedMs += now - lastActive;
      dwell[currentSection] = (dwell[currentSection] || 0) + (now - lastActive);
      lastActive = now;
    }
  }

  function engagedSec() {
    syncTimer();
    return Math.round(engagedMs / 1000);
  }

  function topSection() {
    syncTimer();
    var top = lastViewedSection, max = -1;
    Object.keys(dwell).forEach(function (k) { if (dwell[k] > max) { max = dwell[k]; top = k; } });
    return top;
  }

  var firedTime = {};
  setInterval(function () {
    if (document.hidden) return;
    var sec = engagedSec();
    [15, 30, 60, 120].forEach(function (m) {
      if (sec >= m && !firedTime[m]) {
        firedTime[m] = true;
        sendEvent('engaged_time_milestone', { engaged_time_sec: m, current_section: currentSection, max_scroll_percent: maxScroll });
      }
    });
  }, 3000);

  var firedScroll = {};
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var el = document.documentElement;
      var pct = Math.min(100, Math.round(((window.scrollY || el.scrollTop) / Math.max(1, el.scrollHeight - innerHeight)) * 100));
      maxScroll = Math.max(maxScroll, pct);
      [25, 50, 75, 100].forEach(function (m) {
        if (pct >= m && !firedScroll[m]) {
          firedScroll[m] = true;
          sendEvent('scroll_milestone', { percent_scrolled: m, last_section: lastViewedSection, engaged_time_sec: engagedSec() });
        }
      });
    });
  }, { passive: true });

  var sections = document.querySelectorAll('[data-track-section]');
  var viewed = {};
  var timers = {};
  if ('IntersectionObserver' in window && sections.length) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var name = entry.target.getAttribute('data-track-section');
        if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
          syncTimer();
          currentSection = name;
          if (!viewed[name] && !timers[name]) {
            timers[name] = setTimeout(function () {
              viewed[name] = true;
              lastViewedSection = name;
              sendEvent('section_view', { section_name: name, engaged_time_sec: engagedSec(), traffic_source: source });
            }, 1500);
          } else if (viewed[name]) {
            lastViewedSection = name;
          }
        } else if (timers[name]) {
          clearTimeout(timers[name]);
          delete timers[name];
        }
      });
    }, { threshold: [0.35] });
    sections.forEach(function (el) { observer.observe(el); });
  }

  var steps = document.querySelector('.steps');
  if (steps) {
    var swiped = {};
    steps.addEventListener('scroll', function () {
      var maxLeft = steps.scrollWidth - steps.clientWidth;
      if (maxLeft <= 20) return;
      var ratio = Math.round((steps.scrollLeft / maxLeft) * 100);
      [35, 80].forEach(function (m) {
        if (ratio >= m && !swiped[m]) {
          swiped[m] = true;
          sendEvent('how_steps_swipe', { swipe_progress_pct: m, engaged_time_sec: engagedSec() });
        }
      });
    }, { passive: true });

    // Dots under the swipeable steps on phones: show which step is in view, and jump on tap.
    var dots = document.querySelectorAll('.steps-dots button');
    var stepItems = steps.querySelectorAll('.step');
    if (dots.length && dots.length === stepItems.length) {
      var markDot = function () {
        var left = steps.getBoundingClientRect().left;
        var active = 0, best = Infinity;
        stepItems.forEach(function (step, i) {
          var d = Math.abs(step.getBoundingClientRect().left - left);
          if (d < best) { best = d; active = i; }
        });
        dots.forEach(function (dot, i) {
          if (i === active) dot.setAttribute('aria-current', 'step');
          else dot.removeAttribute('aria-current');
        });
      };
      steps.addEventListener('scroll', markDot, { passive: true });
      dots.forEach(function (dot, i) {
        dot.addEventListener('click', function () {
          var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          steps.scrollTo({ left: stepItems[i].offsetLeft - stepItems[0].offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
        });
      });
      markDot();
    }
  }

  document.querySelectorAll('.faq details').forEach(function (details, i) {
    details.addEventListener('toggle', function () {
      if (!details.open) return;
      var summary = details.querySelector('summary');
      sendEvent('faq_expand', { question: (summary ? summary.textContent.trim() : 'faq_' + (i + 1)).slice(0, 100), faq_index: i + 1, engaged_time_sec: engagedSec() });
    });
  });

  var exitDestination = 'tab_close_or_back';
  var exitSent = false;
  document.addEventListener('click', function (e) {
    var link = e.target.closest ? e.target.closest('a') : null;
    if (!link) return;
    if (link.hasAttribute('data-cookie-settings')) {
      e.preventDefault();
      showBanner(true);
      return;
    }
    var href = link.getAttribute('href') || '';
    var store = link.getAttribute('data-store');
    var zone = link.closest('header') ? 'header' : (link.closest('footer') ? 'footer' : 'body');
    var text = (link.textContent || link.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (store) {
      var placement = link.getAttribute('data-placement') || zone;
      exitDestination = 'store_' + store + '_' + placement;
      sendEvent('store_click', {
        store: store, placement: placement, traffic_source: source, traffic_medium: medium,
        traffic_campaign: campaign, last_section: lastViewedSection, top_section: topSection(),
        max_scroll_percent: maxScroll, engaged_time_sec: engagedSec(), transport_type: 'beacon'
      });
    } else if (href.indexOf('mailto:') === 0) {
      exitDestination = 'mailto_contact';
      sendEvent('contact_click', { nav_location: zone, engaged_time_sec: engagedSec(), transport_type: 'beacon' });
    } else if (href.charAt(0) === '#' || href.indexOf('./#') === 0) {
      sendEvent('nav_click', { link_target: href, link_text: text, nav_location: zone, engaged_time_sec: engagedSec() });
    } else if (/^(privacy|terms)\.html/.test(href)) {
      exitDestination = 'internal_' + href.replace(/\.html.*$/, '');
      sendEvent('nav_click', { link_target: href, link_text: text, nav_location: zone, engaged_time_sec: engagedSec(), transport_type: 'beacon' });
    } else if (/^https?:\/\//i.test(href) && link.hostname !== location.hostname) {
      exitDestination = 'external_' + link.hostname.replace(/^www\./, '');
      sendEvent('outbound_exit', { destination_url: href, destination_host: link.hostname, link_text: text, nav_location: zone, engaged_time_sec: engagedSec(), transport_type: 'beacon' });
    }
  }, true);

  function sendExitSummary() {
    if (exitSent) return;
    exitSent = true;
    sendEvent('page_exit', {
      engaged_time_sec: engagedSec(), max_scroll_percent: maxScroll,
      sections_viewed_count: Object.keys(viewed).length || 1, last_section: lastViewedSection,
      top_section: topSection(), exit_destination: exitDestination, traffic_source: source, transport_type: 'beacon'
    });
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      syncTimer();
      lastActive = null;
      sendExitSummary();
    } else {
      lastActive = Date.now();
      exitSent = false;
      exitDestination = 'tab_close_or_back';
    }
  });
  window.addEventListener('pagehide', sendExitSummary);
})();
