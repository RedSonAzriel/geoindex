// An hourglass whose falling sand builds a moving picture. The picture is drawn on a hidden sheet and every grain takes its tone from the spot it lands on.
var W = 640, H = 664, CX = 320, CY = 332, B = 300, SW = 592, clamp = function (v) { return Math.max(0, Math.min(1, v)); }, ease = function (u) { return u * u * (3 - 2 * u); };
var wide = function (y) { return 9 + 287 * Math.pow(1 - Math.pow(1 - clamp(y / 130), 2.6), 0.75); };
var BUILD = 3, FALL = 1.15, TURN = 1.5;
var VS = "attribute vec4 a;uniform sampler2D tex;uniform vec4 k;uniform vec4 m;uniform float px;uniform float red;varying vec4 col;" +
"float wide(float y){return 9.+287.*pow(1.-pow(1.-clamp(y/130.,0.,1.),2.6),.75);}" +
"void main(){float t=k.x;vec2 p=a.xy;float r=a.z,q=a.w,al=1.,sz=1.35+q*.75;vec3 gold=mix(vec3(.36,.18,.05),vec3(.86,.58,.24),fract(sin(r*91.7+q*473.3)*4373.5));vec3 c=gold;float up=1.;" +
"if(m.x<.5){vec2 h=p;vec4 s=texture2D(tex,vec2((h.x+296.)/592.,1.-(h.y-23.)/277.));if(h.y<23.)s=vec4(0.);al=step(r*.95+.02,pow(s.a,2.3));vec3 i=s.rgb/max(s.a,.01);i*=.8+.55*q;" +
"float st=(1.-h.y/300.)*.58+q*.2,b=clamp((k.y-st)/.22,0.,1.);if(b<=0.)al=0.;float e=smoothstep(.2,1.,b);p=vec2(mix((r-.5)*7.,h.x,e*e),mix(0.,h.y,b*b));c=mix(gold,i,smoothstep(.6,1.,b));" +
"if(b>=1.&&q>.93){float w=fract(t*.22+r*9.);p+=vec2(w*46.,-w*17.+sin(w*9.+r*30.)*4.);al*=(1.-w)*.75;}else if(b>=1.){p+=vec2(sin(t*2.+r*40.),cos(t*1.7+q*40.))*.55;}" +
"float hx=(h.x*.74)+(q-.5)*90.,hy=300.-r*(16.+78.*exp(-hx*hx/21000.)),f=clamp((k.z-q*.28-(h.y/300.)*.22)/.5,0.,1.);p=mix(p,vec2(mix(h.x,hx,f),hy),f*f);" +
"float fy=132.*pow(r,.62),fx=(q*2.-1.)*wide(fy)*.97,g=smoothstep(q*.35,.65+q*.35,k.w);p=mix(p,vec2(fx,fy),g);c=mix(c,gold,g);}" +
"else if(m.x<1.5){float fy=132.*pow(r,.62);p=vec2((q*2.-1.)*wide(fy)*.97,fy);float l=m.y*132.;al=step(fy,l+(abs(p.x)/(wide(l)+1.)-.55)*16.*m.y);up=-1.;if(m.y<=.002)al=0.;}" +
"else{float y=fract(r+t*1.5);y*=y;p=vec2((q-.5)*(4.+y*9.),y*110.);al=(1.-y)*m.z;sz*=.9;}" +
"if(abs(p.x)>wide(p.y)-3.)al=0.;col=vec4(c,al);if(al<.01){gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=0.;}else{gl_Position=vec4(p.x/320.,-(p.y*up)/332.,0.,1.);gl_PointSize=sz*px;}}";
var FS = "precision mediump float;varying vec4 col;void main(){vec2 d=gl_PointCoord-.5;if(dot(d,d)>.25)discard;gl_FragColor=vec4(col.rgb*col.a,col.a);}";

var bulb = function (c, s) { c.beginPath(); for (var y = 0; y <= B - 26; y += 4) c.lineTo(CX + wide(y), CY + s * y); c.quadraticCurveTo(CX + 296, CY + s * B, CX + 262, CY + s * B); c.lineTo(CX - 262, CY + s * B); c.quadraticCurveTo(CX - 296, CY + s * B, CX - wide(B - 26), CY + s * (B - 26)); for (y = B - 26; y >= 0; y -= 4) c.lineTo(CX - wide(y), CY + s * y); c.closePath(); };
function light(c, s, tone, pulse) {
  var g = c.createRadialGradient(CX, CY + s * 165, 10, CX, CY + s * 165, 330), dim = s < 0 ? 0.62 : 1, mix = function (a, b) { return "rgb(" + a.map(function (v, i) { return Math.round((v + (b[i] - v) * tone) * dim * pulse); }).join(",") + ")"; };
  g.addColorStop(0, mix([250, 226, 176], [244, 196, 142])); g.addColorStop(0.45, mix([214, 164, 96], [196, 108, 58])); g.addColorStop(1, mix([92, 52, 22], [64, 14, 8])); c.save(); bulb(c, s); c.fillStyle = g; c.fill(); c.restore();
}
function frame(c) {
  c.clearRect(0, 0, W, H); [1, -1].forEach(function (s) {
    bulb(c, s); c.lineWidth = 7; c.strokeStyle = "rgba(255,240,214,.13)"; c.stroke(); c.lineWidth = 1.8; c.strokeStyle = "rgba(255,240,214,.62)"; c.stroke();
    c.save(); bulb(c, s); c.clip(); c.strokeStyle = "rgba(255,250,236,.2)"; c.lineCap = "round"; c.lineWidth = 13; c.beginPath(); for (var y = 42; y < 236; y += 6) c.lineTo(CX - wide(y) + 24, CY + s * y); c.stroke(); c.strokeStyle = "rgba(255,250,236,.32)"; c.lineWidth = 2.5; c.beginPath(); for (y = 60; y < 200; y += 6) c.lineTo(CX + wide(y) - 15, CY + s * y); c.stroke(); c.restore();
    var y0 = CY + s * (B + 1), g = c.createLinearGradient(0, y0, 0, y0 + s * 26); g.addColorStop(0, "#7a4a22"); g.addColorStop(0.35, "#4a2911"); g.addColorStop(1, "#1f1006"); c.fillStyle = g; c.beginPath(); c.roundRect(4, Math.min(y0, y0 + s * 26), W - 8, 26, 7); c.fill(); c.fillStyle = "rgba(255,214,150,.32)"; c.fillRect(14, s > 0 ? y0 + 1 : y0 - 3, W - 28, 1.6);
  });
  c.fillStyle = "#c79a4a"; c.beginPath(); c.roundRect(CX - 21, CY - 7, 42, 14, 6); c.fill(); c.fillStyle = "rgba(60,30,8,.55)"; c.fillRect(CX - 19, CY + 2, 38, 2);
}

// els: { turn, back, sand, front } (a wrapper and three stacked canvases). on.end is called when a picture has run its time.
export function hourglass(els, on) {
  var small = els.back.clientWidth < 460, dpr = Math.min(2, window.devicePixelRatio || 1), still = on.still, n = small ? 90000 : 190000, sheet = document.createElement("canvas"), q = small ? 1 : 2; sheet.width = SW * q; sheet.height = 277 * q; var sc = sheet.getContext("2d");
  var k = Math.max(1, els.back.clientWidth / W * dpr); [els.back, els.sand, els.front].forEach(function (c) { c.width = W * k; c.height = H * k; }); var b2 = els.back.getContext("2d"), f2 = els.front.getContext("2d"); b2.scale(k, k); f2.scale(k, k); frame(f2);
  var gl = els.sand.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false }), U = {}, now = null, next = null, stage = "idle", at = 0, life = 9, tone = 0, clock = 0, last = 0, raf = 0, dead = false, paused = false, told = false;
  if (gl && gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 1) gl = null;
  if (gl) {
    var make = function (ty, s) { var x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; }, pr = gl.createProgram(); gl.attachShader(pr, make(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, make(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(pr, 0, "a"); gl.linkProgram(pr); gl.useProgram(pr);
    var d = new Float32Array(n * 4), cols = Math.ceil(Math.sqrt(n * SW / 290)), rows = Math.ceil(n / cols); for (var i = 0; i < n; i++) { d[i * 4] = -296 + ((i % cols) + Math.random()) * SW / cols; d[i * 4 + 1] = 12 + (Math.floor(i / cols) + Math.random()) * 288 / rows; d[i * 4 + 2] = Math.random(); d[i * 4 + 3] = Math.random(); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); ["k", "m", "px"].forEach(function (u) { U[u] = gl.getUniformLocation(pr, u); }); gl.viewport(0, 0, els.sand.width, els.sand.height); gl.uniform1f(U.px, k * (small ? 1.4 : 1.05));
  }
  var paint = function () {
    var e = clock - at, build = 0, fall = 0, turn = 0, level = 0, flow = 0;
    if (still) { build = 2; level = 0.5; } else if (stage === "build") { build = e / BUILD * 1.02; level = clamp(1 - e / (BUILD + life)); flow = level > 0.01 ? 1 : 0; } else if (stage === "fall") { build = 2; fall = e / FALL; } else if (stage === "turn") { build = 2; fall = 2; turn = clamp(e / TURN); } else { level = 1; }
    if (now && stage !== "turn") { sc.setTransform(1, 0, 0, 1, 0, 0); if (stage === "build" || still) { sc.clearRect(0, 0, sheet.width, sheet.height); sc.scale(SW / 640 * q, 277 / 300 * q); now.draw(sc, still ? 4 : Math.max(0, e - 1.9)); } }
    var want = now ? now.tone : 0; tone += (want - tone) * (still ? 1 : 0.03); b2.clearRect(0, 0, W, H); var pulse = still ? 1 : 1 + Math.sin(clock * 7.3) * 0.008 + Math.sin(clock * 3.1) * 0.014; light(b2, 1, tone, pulse); light(b2, -1, tone, pulse);
    if (gl && now && !still && (stage === "build" ? e > BUILD * 0.72 : stage === "fall" && e < 0.3)) { b2.save(); bulb(b2, 1); b2.clip(); b2.globalAlpha = 0.8 * (stage === "build" ? clamp((e - BUILD * 0.72) / 1.1) : 1 - e / 0.3); b2.drawImage(sheet, CX - 296, CY + 23, SW, 277); b2.restore(); }
    if (gl && still) { b2.save(); bulb(b2, 1); b2.clip(); b2.globalAlpha = 0.8; b2.drawImage(sheet, CX - 296, CY + 23, SW, 277); b2.restore(); }
    if (!gl) { if (now && stage === "build") { b2.save(); bulb(b2, 1); b2.clip(); b2.globalAlpha = still ? 1 : clamp(e / BUILD); b2.drawImage(sheet, CX - 296, CY + 23, SW, 277); b2.restore(); } return turn; }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.uniform4f(U.k, clock % 1000, build, fall, turn);
    if (now) { gl.uniform4f(U.m, 0, 0, 0, 0); gl.drawArrays(gl.POINTS, 0, n); } if (level > 0) { gl.uniform4f(U.m, 1, level, 0, 0); gl.drawArrays(gl.POINTS, 0, Math.floor(n * 0.42)); } if (flow && !still) { gl.uniform4f(U.m, 2, 0, flow, 0); gl.drawArrays(gl.POINTS, 0, 1500); } return turn;
  };
  var pour = function () { now = next; life = now.life; stage = "build"; at = clock; told = false; els.turn.style.transform = "none"; };
  var tick = function (ms) {
    raf = 0; if (dead) return; clock += Math.min(0.05, (ms - last) / 1000); last = ms; var e = clock - at;
    if (stage === "fall" && e >= FALL) { stage = "turn"; at = clock; } else if (stage === "turn" && e >= TURN) pour(); else if (stage === "build" && e >= BUILD + life && !told) { told = true; on.end(); }
    var turn = paint(); if (stage === "turn") els.turn.style.transform = "rotate(" + (180 * ease(turn)).toFixed(2) + "deg) scale(" + (1 - 0.27 * Math.sin(turn * Math.PI)).toFixed(3) + ")"; if (!paused) raf = requestAnimationFrame(tick);
  };
  var wake = function () { if (!raf && !dead && !paused) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  return {
    // scene: { draw(ctx, seconds), tone, life }. The old picture falls, the glass turns, and the new one pours in.
    show: function (scene) { next = scene; if (still) { now = scene; stage = "build"; at = clock; paint(); return; } if (!now) pour(); else if (stage === "build") { stage = "fall"; at = clock; } wake(); },
    pause: function (v) { paused = v; if (!v) wake(); }, resting: function () { return stage === "build"; },
    stop: function () { dead = true; cancelAnimationFrame(raf); var x = gl && gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); }
  };
}
