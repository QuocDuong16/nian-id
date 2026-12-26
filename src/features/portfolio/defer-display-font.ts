/**
 * Inline script that swaps Newsreader in once, instead of face by face.
 *
 * Newsreader is a variable font shipped as latin / vietnamese / latin-ext ×
 * normal / italic, and `font-display: swap` makes each file take effect as it
 * arrives. On a slow connection that leaves the page in mixed fallback/webfont
 * states, and every intermediate wrap moves the content below it (homepage CLS
 * 0.165 under real throttling). Essay pages also need the wire for their cover,
 * which is the LCP element.
 *
 * While the class is present, `--font-serif` resolves to the fallback stack
 * (see globals.css), so the browser requests nothing on its own. The script
 * then asks the FontFaceSet for exactly the faces the page's text needs and
 * removes the class when they are all in.
 *
 * It runs from a `<script dangerouslySetInnerHTML>` placed as the last child of
 * a page root. During the first parse (`readyState === "loading"`) the class
 * goes on `<html>`, before any layout exists. On a client-side navigation it
 * goes on the script's parent instead, so the shell keeps its type and nothing
 * is deferred when every face is already loaded.
 *
 * Kept ES5 and self-contained because it ships verbatim inside the document.
 */
export const DEFER_DISPLAY_FONT_SCRIPT = `(function(){
var initial=document.readyState==="loading";
var scope=initial?document.documentElement:document.currentScript&&document.currentScript.parentElement;
var fonts=document.fonts;
if(!scope||!scope.classList||!fonts||!fonts.load||!fonts.check||!window.Promise)return;
var FAMILY='1em "Newsreader"',ITALIC="italic "+FAMILY;
var armed=false,released=false;
var arm=function(){if(armed)return;armed=true;scope.classList.add("defer-display-font")};
var release=function(){if(released)return;released=true;scope.classList.remove("defer-display-font")};
if(initial)arm();
var pageText=function(){return document.body?document.body.textContent||"":""};
/* Only serif italics (the hero accent) need the italic faces; sans italics do not. */
var hasSerifItalic=function(){
return Array.prototype.some.call(document.querySelectorAll("em, i, cite, dfn, q"),function(el){
return (window.getComputedStyle(el).fontFamily||"").indexOf("Newsreader Fallback")!==-1;
});
};
/* Essay covers are the LCP element: let the cover have the wire first. */
var afterCover=function(next){
var cover=document.querySelector(".essay-figure-frame img");
if(!cover||cover.complete)return next();
var timer=setTimeout(next,3000);
cover.addEventListener("load",function(){clearTimeout(timer);requestAnimationFrame(function(){requestAnimationFrame(next)})},{once:true});
cover.addEventListener("error",function(){clearTimeout(timer);next()},{once:true});
};
/* Computed styles only know the serif stack once the stylesheet is applied. */
var afterStyle=function(next){
var waiting=0;
Array.prototype.forEach.call(document.querySelectorAll('link[rel="stylesheet"]'),function(link){
if(link.sheet)return;
waiting+=1;
link.addEventListener("load",next,{once:true});
link.addEventListener("error",next,{once:true});
});
if(!waiting)next();
};
var once=function(fn){var called=false;return function(){if(called)return;called=true;fn()}};
afterCover(once(function(){afterStyle(once(function(){
var text=pageText(),pending=[];
if(!fonts.check(FAMILY,text))pending.push(fonts.load(FAMILY,text));
if(hasSerifItalic()&&!fonts.check(ITALIC,text))pending.push(fonts.load(ITALIC,text));
if(!pending.length)return release();
arm();
window.Promise.all(pending).then(release,release);
}))}));
})();`;
