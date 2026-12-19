// Marketing analytics. Silktide is the source of truth for consent.
// Neither vendor's SDK is requested before Analytics is accepted.
(function () {
  var TOKEN = 'phc_uxzeN4ajoJ7SwKXUscqYrhgzRMSHv6hw6ob6s8caHHzv';
  var API_HOST = 'https://eu.i.posthog.com';
  var GA_ID = 'G-N82QYB8HRH';
  var GA_DISABLED = 'ga-disable-' + GA_ID;
  var granted = false;
  var consentTimer = null;
  var googleStarted = false;
  var posthogStarted = false;
  var posthogInstance = null;
  var pageviewSent = false;
  window[GA_DISABLED] = true;

  function gtag() {
    window.dataLayer.push(arguments);
  }

  function startGoogle() {
    window[GA_DISABLED] = false;
    if (googleStarted) {
      gtag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
    googleStarted = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = gtag;
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', GA_ID);
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(script);
  }

  function enablePostHogCapture() {
    if (!granted || !posthogInstance) return;
    if (posthogInstance.has_opted_out_capturing()) {
      // Don't emit the SDK's automatic opt-in event.
      posthogInstance.opt_in_capturing({ captureEventName: false });
    }
    if (!pageviewSent) {
      pageviewSent = true;
      posthogInstance.capture('$pageview');
    }
  }

  function startPostHog() {
    if (posthogStarted) {
      enablePostHogCapture();
      return;
    }
    posthogStarted = true;
    // Official PostHog loader stub. Only install it after a confirmed grant.
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog&&window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    window.posthog.init(TOKEN, {
      api_host: API_HOST,
      person_profiles: 'identified_only',
      opt_out_capturing_by_default: true,
      capture_pageview: false,
      capture_pageleave: false,
      autocapture: false,
      capture_dead_clicks: false,
      enable_heatmaps: false,
      capture_performance: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_web_experiments: true,
      advanced_disable_feature_flags: true,
      request_batching: false,
      loaded: function (instance) {
        posthogInstance = instance;
        if (granted) enablePostHogCapture();
        else instance.opt_out_capturing();
      }
    });
  }

  function allowAnalytics() {
    clearTimeout(consentTimer);
    // Silktide can call Reject and Accept in the same click. Start only
    // after the final callback, so a transient grant can't load either SDK.
    consentTimer = setTimeout(function () {
      consentTimer = null;
      granted = true;
      startGoogle();
      startPostHog();
    }, 0);
  }

  function stopAnalytics() {
    clearTimeout(consentTimer);
    consentTimer = null;
    granted = false;
    window[GA_DISABLED] = true;
    if (googleStarted) gtag('consent', 'update', { analytics_storage: 'denied' });
    if (posthogInstance) posthogInstance.opt_out_capturing();
  }

  window.woldsAnalytics = {
    allow: allowAnalytics,
    stop: stopAnalytics,
    capture: function (name, props) {
      if (!granted) return;
      if (googleStarted) gtag('event', name, props || {});
      if (posthogInstance) posthogInstance.capture(name, props || {});
    }
  };
})();
