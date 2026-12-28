/**
 * Theme and motion live as attributes on <html>, so CSS never waits for React.
 * The inline script below sets both before first paint. It also marks two kinds of visit
 * (see base.css): one that starts at a section, such as /#contact, until the page has loaded,
 * and a fresh one to the top of the home page, until its opening view has been painted.
 */
export type Theme = "dark" | "light";
export type Motion = "full" | "reduce";

export const THEME_KEY = "gt-theme";
export const MOTION_KEY = "gt-motion";
export const PREFERENCE_EVENT = "gt-preference";

export const preferenceScript = `(function(){var d=document.documentElement,s,t,m;try{s=localStorage;t=s.getItem("${THEME_KEY}");m=s.getItem("${MOTION_KEY}")}catch(e){}var q=function(x){return matchMedia(x).matches};d.dataset.theme=t==="light"||t==="dark"?t:q("(prefers-color-scheme: light)")?"light":"dark";d.dataset.motion=m==="full"||m==="reduce"?m:q("(prefers-reduced-motion: reduce)")?"reduce":"full";if(/Mac|iP(hone|ad|od)/.test(navigator.platform))d.dataset.mac="";if(location.hash){d.dataset.arriving="";addEventListener("load",function(){setTimeout(function(){delete d.dataset.arriving},300)})}else if(location.pathname==="/"){var n=performance.getEntriesByType("navigation")[0];if(n&&n.type==="navigate"){d.dataset.opening="";var o=function(){delete d.dataset.opening};addEventListener("load",o);try{new PerformanceObserver(o).observe({type:"paint",buffered:true})}catch(e){}}}})()`;
