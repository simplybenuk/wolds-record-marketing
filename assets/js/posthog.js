// PostHog analytics for the marketing site.
//
// Uses the same PostHog project as the app (app.woldsrecord.com), so a
// visitor's marketing journey links to their sign-up and app usage. The
// PostHog cookie is set on .woldsrecord.com, which both sites can read.
//
// Consent, driven by the Silktide banner's Analytics category:
// - No choice yet: PostHog sends nothing.
// - Accepted: normal tracking with cookies.
// - Rejected: cookieless tracking. Nothing is stored in the browser, and
//   PostHog counts the visitor with a daily-rotating, privacy-preserving hash.
(function () {
  var TOKEN = 'phc_uxzeN4ajoJ7SwKXUscqYrhgzRMSHv6hw6ob6s8caHHzv';
  var API_HOST = 'https://eu.i.posthog.com';

  // Official PostHog loader stub: queues calls until array.js loads.
  !function(t,e){var o,n,p,r;e.__SV||(window.posthog&&window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);

  // Consent choice from the banner, applied once the SDK has loaded.
  var pendingConsent = null;
  var ph = null; // the loaded PostHog instance
  var pageviewSent = false;

  function applyConsent(granted) {
    var status = ph.get_explicit_consent_status();
    if (granted && status !== 'granted') ph.opt_in_capturing();
    if (!granted && status !== 'denied') ph.opt_out_capturing();
    // The page view is captured here, after the choice is applied, so the
    // landing page (with its UTM tags and referrer) is recorded under the
    // same ID as the rest of the visit. Automatic page view capture would
    // send it before the switch to cookies.
    if (!pageviewSent) {
      pageviewSent = true;
      ph.capture('$pageview');
    }
  }

  window.posthog.init(TOKEN, {
    api_host: API_HOST,
    person_profiles: 'identified_only',
    cookieless_mode: 'on_reject',
    capture_pageview: false,
    capture_pageleave: true,
    loaded: function (instance) {
      ph = instance;
      if (pendingConsent !== null) {
        applyConsent(pendingConsent);
      } else if (ph.get_explicit_consent_status() !== 'pending') {
        // Silktide only re-runs onAccept on later page loads, never
        // onReject, so a returning visitor who rejected is picked up from
        // the choice PostHog stored. An accept still arrives from Silktide.
        applyConsent(ph.get_explicit_consent_status() === 'granted');
      }
    }
  });

  // Silktide can fire more than one callback for a single click: clicking
  // Accept first runs onReject (when it saves the closed preferences panel)
  // and then onAccept. Act only on the last choice, after the click handler
  // has finished.
  var consentTimer = null;
  function setConsent(granted) {
    pendingConsent = granted;
    if (consentTimer) clearTimeout(consentTimer);
    consentTimer = setTimeout(function () {
      consentTimer = null;
      if (ph) applyConsent(pendingConsent);
    }, 0);
  }

  window.woldsAnalytics = {
    // Silktide runs these callbacks when the visitor chooses. On later page
    // loads it re-runs only onAccept.
    enablePosthog: function () { setConsent(true); },
    disablePosthog: function () { setConsent(false); },
    capture: function (name, props) {
      window.posthog.capture(name, props || {});
    }
  };
})();
