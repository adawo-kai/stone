// Все шейдеры. Цвет внутри линейный, в sRGB переводит только последний проход.
export const quadV = `out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const H = `precision highp float; precision highp sampler3D;`;

// объёмный шум 64³, считается один раз на видеокарте
export const noiseF = `${H} in vec2 vUv; out vec4 o; uniform float uZ;
vec3 h3(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float gr(vec3 i, vec3 f, vec3 c, float n){ return dot(h3(mod(i + c, n) + 1.) * 2. - 1., f - c); }
float pn(vec3 p, float n){ p *= n; vec3 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(mix(gr(i,f,vec3(0),n),gr(i,f,vec3(1,0,0),n),u.x),mix(gr(i,f,vec3(0,1,0),n),gr(i,f,vec3(1,1,0),n),u.x),u.y),mix(mix(gr(i,f,vec3(0,0,1),n),gr(i,f,vec3(1,0,1),n),u.x),mix(gr(i,f,vec3(0,1,1),n),gr(i,f,vec3(1),n),u.x),u.y),u.z); }
float wo(vec3 p, float n){ p *= n; vec3 i = floor(p), f = fract(p); float m = 9.; for(int a=-1;a<2;a++) for(int b=-1;b<2;b++) for(int c=-1;c<2;c++){ vec3 g = vec3(a,b,c), r = g + h3(mod(i+g,n)+7.) - f; m = min(m, dot(r,r)); } return sqrt(m); }
void main(){ vec3 p = vec3(vUv, uZ); float a = pn(p,4.)+.5*pn(p,8.)+.25*pn(p+.3,16.)+.12*pn(p,32.), b = pn(p+.37,6.)+.5*pn(p,12.)+.25*pn(p,24.);
 o = vec4(.5 + a*.62, .5 + b*.62, 1. - wo(p,6.), .6*(1.-wo(p,14.)) + .4*(.5 + pn(p,30.))); }`;

// туманность: луч идёт сквозь шум; событие меняется вместе с фразой
export const nebulaF = `${H} in vec2 vUv; out vec4 o; uniform sampler3D uN; uniform float uT, uZ, uAsp, uGlow, uTh; uniform vec3 uSeed, uA, uB, uC; uniform vec4 uEv; uniform vec2 uLook;
float h(vec2 p){ ivec2 i = ivec2(p) & 3; int m[16] = int[](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i.y * 4 + i.x]) + .5) / 16.; }
void main(){ vec2 q = (vUv - .5) * vec2(uAsp, 1.); vec3 rd = normalize(vec3(q * 1.15 + uLook, 1.)), ro = uSeed + vec3(0., 0., uZ); float tr = 1.; vec3 c = vec3(0.); float j = h(gl_FragCoord.xy);
 float rr = length(q);
 // нити: берём хребты шума, между ними настоящая чернота
 float w = 4.6 / float(STEPS);
 for(int i = 0; i < STEPS; i++){ float t = (float(i) + j) * w + .5; vec3 p = ro + rd * t; vec4 a = texture(uN, p * .07); vec3 q3 = p + (a.gbr - .5) * 1.7; vec4 b = texture(uN, q3 * .2), f = texture(uN, q3 * .56 + b.r * .2);
  float body = smoothstep(uTh, uTh + .28, a.r * .62 + b.r * .38), ridge = 1. - abs(b.g * 2. - 1.) * 1.9, thin = 1. - abs(f.r * 2. - 1.) * 2.1; ridge = max(0., ridge); thin = max(0., thin);
  float d = body * (.1 + 1.25 * pow(ridge, 3.) * (.35 + thin * .9) + .5 * pow(thin, 5.)), dust = smoothstep(.56, .74, f.g * .5 + b.b * .5) * (.25 + body);
  float m = smoothstep(.47, .55, a.g * .7 + b.a * .3 + .04); vec3 e = mix(uA * 1.15, uB, m) * d * (.3 + .7 * pow(abs(m * 2. - 1.), .8)) + uC * pow(ridge * thin, 5.) * body * 1.7;
  c += tr * e * w * 1.55; tr *= exp(-(d * .55 + dust * 2.3) * w); }
 c = c * c * 1.7 + c * .1; float lu = dot(c, vec3(.3,.55,.15)); c *= uGlow / (1. + lu * .55); c += tr * mix(uA, uB, .3) * .004;
 // железо: старая красная звезда за словами
 if(uEv.x > .001){ vec3 wq = texture(uN, vec3(q * .6, uT * .01)).rgb - .5; float n = wq.r + .5, n2 = clamp(.5 + 1.9 * (texture(uN, vec3(q * .95 + wq.gb * .4, uT * .016)).r - .5) + 1.1 * (texture(uN, vec3(q * 2.6 + wq.rg * .6, uT * .03)).g - .5), 0., 1.), R = .3 + .012 * sin(uT * .7), k = rr / R; float disk = smoothstep(1.02, .97, k), limb = sqrt(max(0., 1. - min(k * k, 1.))); vec3 s = mix(vec3(.55,.045,.01), vec3(1.5,.5,.12), clamp(n2, 0., 1.) * limb) * (.3 + .8 * limb) * (.35 + .9 * clamp(n2, 0., 1.)); c = mix(c, s, disk * uEv.x); c += vec3(1.,.23,.06) * uEv.x * (1. - disk) * (.3 * exp(-(k - 1.) * (5.2 - 5. * n)) + .02 / (k * k)); }
 // кальций: взрыв, оболочка расходится вместе с прокруткой
 if(uEv.y > .001){ float x = uEv.y, fade0 = 1. - smoothstep(.75, 1., x), R = mix(.02, .92, 1. - pow(1. - x, 2.2)), an = atan(q.y, q.x); float n = texture(uN, vec3(q / max(R, .08) * .33, .3 + x * .12)).r, f = texture(uN, vec3(cos(an) * .4, sin(an) * .4, .6)).b; float rim = R * (.86 + .3 * n), dd = rr - rim; float sh = exp(-abs(dd) * mix(26., 9., x)) * (.35 + 1.5 * pow(f, 2.)), dd2 = rr - R * (.62 + .34 * texture(uN, vec3(q / max(R, .08) * .5, .7)).g);  c *= 1. - .6 * smoothstep(rim, rim * .8, rr) * fade0; c += (vec3(.45,.8,1.) * sh * 1.1 + vec3(1.,.36,.14) * exp(-abs(dd2) * mix(30., 12., x)) * .55 * f + vec3(.8,.93,1.) * (.02 / (rr * rr + .004) * exp(-x * 5.5) + .0006 / (rr * rr + .0004))) * fade0; }
 // золото: две нейтронные звезды сходятся и сливаются
 if(uEv.z > .001){ float x = uEv.z, m = smoothstep(.5, .56, x), R = .3 * pow(max(0., 1. - x / .55), .6), a = -9. * pow(max(.02, 1. - x / .56), .45) * 2.4; vec2 p1 = vec2(cos(a), sin(a) * .55) * R; float an = atan(q.y / .55, q.x), rs = length(vec2(q.x, q.y / .55)); float wave = sin(an * 2. - 2. * a + rs * 46.) * exp(-rs * 1.6) * smoothstep(0., .12, x) * (1. - m); c *= 1. + wave * .55; vec3 g = vec3(1.,.74,.3), w = vec3(.85,.95,1.); c += (w * .0011 * (1. - m)) * (1. / (dot(q-p1,q-p1) + .00045) + 1. / (dot(q+p1,q+p1) + .00045)); c += g * .035 * wave * wave * (1. - m); float y = smoothstep(.53, 1., x), Rg = .75 * y; float n = texture(uN, vec3(q * .8 / (.3 + y), .5)).b, n2 = texture(uN, vec3(q * 2.6 / (.3 + y), .2)).a; c += m * (g * exp(-abs(rr - Rg * (.6 + .7 * n)) * 11.) * (.08 + .5 * n2 * n2) * (1. - .4 * y) + w * .08 / (rr * rr + .012) * exp(-y * 15.) + g * .002 / (rr * rr + .0012)) * (1. - smoothstep(.86, 1., x)); }
 float jet = 1. - .35 * smoothstep(.45, 1.1, rr); o = vec4(c * jet, 1.); }`;

export const boxF = `${H} in vec2 vUv; out vec4 o; uniform sampler2D uM; uniform vec2 uPx; void main(){ vec2 q = vUv + uPx * .5; o = (texture(uM, q + uPx) + texture(uM, q - uPx) + texture(uM, q + uPx * vec2(1.,-1.)) + texture(uM, q + uPx * vec2(-1.,1.))) * .25; }`;
export const copyF = `${H} in vec2 vUv; out vec4 o; uniform sampler2D uM; void main(){ o = vec4(texture(uM, vUv).rgb, 1.); }`;

// звёзды: коробка заворачивается, поэтому полёт бесконечный
export const starV = `precision highp float; in vec3 aP; in vec4 aR; uniform float uZ, uT, uAsp, uDpr, uK; uniform vec2 uLook; uniform vec3 uSeed; out vec3 vC; out float vA; out float vS;
void main(){ vec3 p = aP; p.z = mod(aP.z - uZ * .9 - uSeed.z * 3., 1.); float z = .12 + p.z * 5.; vec2 s = (p.xy * 2. - 1.) * 4.4 / z - uLook * .7; float big = pow(aR.x, 14.); float sz = (1.1 + 1.4 * aR.y + big * 13.) * uDpr * (.55 + .9 / z); vS = big; float tw = .72 + .28 * sin(uT * (1. + 3. * aR.z) + aR.w * 40.); vA = tw * smoothstep(0., .1, p.z) * smoothstep(1., .8, p.z) * uK; vC = mix(vec3(1.,.72,.5), vec3(.7,.84,1.), aR.z); gl_Position = vec4(s.x / uAsp * 2. * .5, s.y, 0., 1.); gl_PointSize = max(sz, 1.4 * uDpr) * 1.7; }`;
export const starF = `precision highp float; in vec3 vC; in float vA, vS; out vec4 o; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = dot(q,q); if(d > 1.) discard; float g = exp(-d * mix(5., 16., vS)) + vS * .22 * (exp(-abs(q.x) * 22.) + exp(-abs(q.y) * 22.)) * (1. - d); o = vec4(vC * g * vA, 1.); }`;

// буквы из звёзд: каждая точка летит из темноты на своё место, а потом мимо зрителя
export const wordV = `precision highp float; in vec3 aP; in vec4 aR; uniform float uIn, uOut, uT, uAsp, uFit, uDpr, uCalm, uH; uniform vec2 uC2, uMouse; out float vA; out float vH;
void main(){ float r = aR.x, e = clamp((uIn * 1.55 - r * .55), 0., 1.); e = 1. - pow(1. - e, 3.); vec2 to = aP.xy * uFit; float an = aR.y * 6.2831 + (1. - e) * 2.4, R = .35 + 1.7 * aR.z; vec2 fr = vec2(cos(an), sin(an)) * R; if(uCalm > .5) fr = to; vec2 p = mix(fr, to, e); p += (1. - e) * e * .35 * vec2(sin(aR.w * 30. + uT), cos(aR.w * 21. + uT)) * (1. - uCalm);
 float o2 = uOut * uOut; vec2 dir = normalize(to + vec2(.001) + (aR.yz - .5) * .5); if(uCalm < .5) p += dir * o2 * (.6 + 2.6 * aR.w) * (.3 + length(to)); vec2 m = p - uMouse; float md = exp(-dot(m, m) * 60.); p += normalize(m + .0001) * md * .022 * e; p += .0012 * vec2(sin(uT * 1.7 + aR.w * 50.), cos(uT * 1.3 + aR.y * 50.));
 float tw = .6 + .4 * sin(uT * (1.5 + 4. * aR.z) + aR.w * 60.), fl = exp(-pow((uIn * 1.55 - r * .55 - 1.) * 5., 2.)); vH = clamp(fl + pow(aR.w, 9.) + md, 0., 1.); vA = smoothstep(0., .35, e) * (1. - smoothstep(.45, 1., uOut)) * (tw * (.55 + .45 * aR.z) + fl); gl_Position = vec4((p.x + uC2.x) / uAsp * 2., (p.y + uC2.y) * 2., 0., 1.); gl_PointSize = (1.35 + 1.3 * aR.z + 7. * pow(aR.w, 22.) + fl * 1.6 + o2 * 5.) * uH * uDpr; }`;
export const wordF = `precision highp float; in float vA, vH; uniform vec3 uTint; uniform float uInk; out vec4 o; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = dot(q,q); if(d > 1.) discard; float g = exp(-d * 2.6) * vA; o = mix(vec4(mix(uTint, vec3(1.,.98,.94), .55 + .45 * vH) * g * 1.25, 0.), vec4(uTint * .004, 1.) * min(1., g * 1.5), uInk); }`;
export const veilF = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uM; uniform vec3 uTint; uniform float uK, uInk, uFront; void main(){ vec4 t = texture(uM, vUv); float s = smoothstep(.12, .62, t.r); vec4 a = vec4(uTint * t.r * t.r * .34, t.g * .62), f = vec4(mix(uTint, vec3(1.), .12) * s * .68, max(min(1., t.g * 1.15) * .8, s * .72)); o = mix(mix(a, f, uFront), vec4(uTint * .006, 1.) * s * .93, uInk) * uK; }`;
export const veilV = `out vec2 vUv; uniform vec2 uS, uC2; uniform float uAsp; void main(){ vUv = uv; gl_Position = vec4((position.x * uS.x * .5 + uC2.x) / uAsp * 2., (position.y * uS.y * .5 + uC2.y) * 2., 0., 1.); }`;

// камень
export const rockV = `precision highp float; in vec3 aRest; in float aEdge, aDepth, aBit; uniform float uBit, uMorph; out vec3 vN, vW, vP; out float vE, vD; void main(){ vec3 sp = normalize(aRest), ps = position + (sp * (aDepth < 0. ? 1.12 : .55) - aRest) * uMorph; vec4 w = modelMatrix * vec4(ps * (1. - aBit * uBit), 1.); vW = w.xyz; vP = aRest; vE = aEdge; vD = aDepth; vN = mat3(modelMatrix) * normalize(mix(normal, sp, uMorph)); gl_Position = projectionMatrix * viewMatrix * w; }`;
export const rockF = `${H} in vec3 vN, vW, vP; in float vE, vD; out vec4 o; uniform sampler3D uN; uniform sampler2D uSpace; uniform vec2 uRes; uniform vec4 uHit[3]; uniform float uOpen, uSeam, uSeamR, uCrack, uT, uFlash, uDim, uEarth; uniform vec3 uHot, uBish; uniform mat3 uEM; uniform sampler2D uLand;
vec3 earth(vec3 n, vec3 v, vec3 L){ vec3 d = normalize(uEM * normalize(vP)); vec2 g = vec2(atan(d.x, d.z) / 6.283185 + .5, asin(clamp(d.y, -1., 1.)) / 3.141593 + .5); vec2 m = textureLod(uLand, g, 0.).rg; float lat = abs(d.y), n1 = texture(uN, d * .8).r, n2 = texture(uN, d * 2.3).a, n3 = texture(uN, d * 1.7 + .4).g, n4 = texture(uN, d * 5.).a; float land = smoothstep(.35, .6, m.r + (n4 - .5) * .12);
 float dry = smoothstep(.2, .32, lat) * smoothstep(.66, .5, lat + (n1 - .5) * .5) * smoothstep(.36, .6, n3 + .14), snow = smoothstep(.88, .95, lat + (n2 - .5) * .1 + (d.y < 0. ? .06 : 0.)); vec3 a = mix(vec3(.035,.105,.03), vec3(.1,.15,.045), n2); a = mix(a, vec3(.5,.34,.17) * (.7 + .6 * n2), dry); a = mix(a, vec3(.13,.13,.08), smoothstep(.72, .85, lat)); a = mix(a, vec3(.8,.86,.92), snow); a *= .65 + .7 * n4;
 vec3 sea = mix(vec3(.006,.03,.085), vec3(.02,.17,.22), smoothstep(.05, .9, m.g)); vec3 al = mix(sea, a, land); float nl = dot(n, L), day = smoothstep(-.12, .3, nl); vec3 w = texture(uN, d * .55 + vec3(0., uT * .002, 0.)).rgb - .5; float cl = smoothstep(.5, .74, texture(uN, d * 1.15 + w * .5 + vec3(uT * .004, 0., 0.)).r * .62 + texture(uN, d * 3.4 + w).r * .3 + .06 * n4), cs = smoothstep(.5, .74, texture(uN, normalize(d + uEM * L * .02) * 1.15 + w * .5 + vec3(uT * .004, 0., 0.)).r * .62 + .17); al *= 1. - .45 * cs; al = mix(al, vec3(.86,.89,.93), cl * .92);
 vec3 c = al * (2.5 * max(nl, 0.) * day + .035) ; c += (1. - land) * (1. - cl) * pow(max(dot(n, normalize(L + v)), 0.), 60.) * vec3(1.3,1.15,.9) * day; float f = 1. - max(dot(n, v), 0.); c += vec3(.12,.36,.95) * pow(f, 2.6) * (.1 + 1.25 * day); return c; }
float ht(vec3 p){ return texture(uN, p * 1.7).a * .32 + texture(uN, p * 4.1).a * .13; }
void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW); vec2 suv = gl_FragCoord.xy / uRes; bool cap = vD >= 0.; vec3 sp = texture(uSpace, suv + n.xy * .03).rgb;
 if(cap && uOpen < .002) { o = vec4(vec3(.03), 1.); return; }
 float e = .012, h1 = ht(vP), h0 = h1 + texture(uN, vP * .55).b * .55; vec3 bump = (vec3(ht(vP + vec3(e,0,0)), ht(vP + vec3(0,e,0)), ht(vP + vec3(0,0,e))) - h1) / e;
 vec3 rx = dFdx(vP), ry = dFdy(vP), wx = dFdx(vW), wy = dFdy(vW); vec3 r1 = cross(wy, n), r2 = cross(n, wx); float det = dot(wx, r1); vec3 sg = sign(det) * (dot(bump, rx) * r1 + dot(bump, ry) * r2); vec3 bn = normalize(abs(det) * n - sg * (cap ? .05 : .105));
 vec4 a = texture(uN, vP * .33 + .1), b = texture(uN, vP * 1.1); vec3 alb; float gl = 0., sh = 24.;
 if(!cap){ alb = mix(vec3(.15,.142,.135), vec3(.41,.395,.37), smoothstep(.3, .72, h0 * .75 + a.r * .35)); alb = mix(alb, vec3(.33,.19,.1), smoothstep(.56, .78, a.g) * smoothstep(.45, .7, b.r) * .75); alb *= .72 + .5 * smoothstep(.2, .6, h0); gl = .1; }
 else { alb = mix(vec3(.3,.29,.28), vec3(.62,.6,.565), smoothstep(.3, .75, b.r)); float ch = texture(uN, vP * 1.45).b; alb = mix(alb, vec3(.72,.69,.63), smoothstep(.62, .7, ch)); alb = mix(alb, vec3(.2,.19,.185), smoothstep(.6, .72, texture(uN, vP * 2.3 + .4).b) * .7); float fe = smoothstep(.72, .8, texture(uN, vP * 3.1 + .7).a); alb = mix(alb, vec3(.8,.72,.55), fe * .8); gl = .12 + fe * 1.6; sh = 40.; alb = mix(vec3(.07), alb, smoothstep(.012, .05, vD)); }
 vec3 L = normalize(vec3(-.55, .85, .72)), F = normalize(vec3(.9, -.1, .35)); float d = max(dot(bn, L), 0.), f = max(dot(bn, F), 0.), sky = .5 + .5 * bn.y, spc = pow(max(dot(bn, normalize(L + v)), 0.), sh) * gl; float rimL = pow(1. - max(dot(n, v), 0.), 3.);
 vec3 c = alb * (vec3(1.9,1.84,1.72) * d + vec3(.32,.36,.42) * f + mix(vec3(.2,.18,.16), vec3(.42,.45,.5), sky)) + spc * vec3(1.,.95,.85) + rimL * .1 * vec3(.8,.9,1.) * sky;
 // космос просвечивает: в сердцевине и в трещинах
 float core = length(vP), jag = texture(uN, vP * 1.3).r - .5;
 if(cap){ float k = smoothstep(.62, .5, core + jag * .5) * uOpen, lip = exp(-pow((core + jag * .5 - .59) * 16., 2.)) * uOpen; c = mix(c, sp * 1.7 + uHot * .04, k); c += uHot * lip * .7; }
 else { float w = 0.; if(uCrack > .5 && uHit[0].w > 0.) for(int i = 0; i < 3; i++){ float R = uHit[i].w; if(R <= 0.) continue; float q = distance(vP, uHit[i].xyz) + jag * .5; w = max(w, smoothstep(R, R - .45, q) * (.5 + .22 * float(i))); } float sd = distance(normalize(vP), uBish); w = max(w, uSeam * smoothstep(uSeamR, uSeamR - .35, sd + jag * .3)); float line = vE + (texture(uN, vP * 3.3).r - .5) * .03 + max(0., jag) * .02; float wd = .035 * w; if(uEarth > 0.) { float ek = smoothstep(0., .14, uEarth * 1.15 - texture(uN, vP * .9 + .2).b * .75 - texture(uN, vP * 3.).a * .25); c = mix(c, earth(n, v, L), ek); } float cr = smoothstep(wd, wd * .45, line) * step(.01, w), hl = exp(-max(line, 0.) * 13.) * w; vec3 gold = vec3(1.3,.82,.26) * (.55 + .9 * texture(uN, vP * 5.).a + 1.6 * pow(max(dot(normalize(n + (b.rgb - .5) * .7), normalize(L + v)), 0.), 18.)); vec3 ins = mix(sp * 1.9 + uHot * (.12 + uFlash * 1.6), gold, uSeam); c *= 1. - .45 * smoothstep(.1, .0, line) * w; c = mix(c, ins, cr); c += mix(uHot * (.1 + .7 * uFlash), vec3(.5,.27,.06) * (.25 + 2.2 * uEarth * exp(-pow((sd - uSeamR + .3) * 4., 2.))), uSeam) * hl; }
 c += uHot * uFlash * .12; o = vec4(c * uDim, 1.); }`;
export const maskF = `precision highp float; out vec4 o; void main(){ o = vec4(1.); }`;
export const blurF = `${H} in vec2 vUv; out vec4 o; uniform sampler2D uM; uniform vec2 uD; void main(){ vec4 c = texture(uM, vUv) * .1964; float w[4] = float[](.1747,.1209,.0655,.0407); for(int i = 1; i < 5; i++){ c += (texture(uM, vUv + uD * float(i)) + texture(uM, vUv - uD * float(i))) * w[i-1]; } o = c; }`;

// капли складываются в поле, порог поля и есть край жидкости
export const dropV = `precision highp float; in vec4 aD; uniform float uAsp, uPx; out float vK; void main(){ vK = aD.w; gl_Position = vec4(aD.x / uAsp * 2., aD.y * 2., 0., 1.); gl_PointSize = aD.z * uPx; }`;
export const dropF = `precision highp float; in float vK; out vec4 o; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = 1. - dot(q,q); if(d <= 0.) discard; o = vec4(d * d * vK, 0., 0., 1.); }`;

// пылинки и крошка от ударов
export const dustV = `precision highp float; in vec4 aD; uniform float uAsp, uDpr; out float vK; void main(){ vK = aD.w; gl_Position = vec4(aD.x / uAsp * 2., aD.y * 2., 0., 1.); gl_PointSize = aD.z * uDpr; }`;
export const dustF = `precision highp float; in float vK; out vec4 o; void main(){ vec2 q = gl_PointCoord * 2. - 1.; if(max(abs(q.x + q.y * .4), abs(q.y - q.x * .3)) > .8) discard; o = vec4(vec3(.09,.085,.08) * vK, vK); }`;

// сборка кадра: бумага прозрачна, под холстом лежат настоящие буквы
export const finalF = `${H} in vec2 vUv; out vec4 o; uniform sampler2D uRock, uSpace, uField, uShade, uShade2, uWave; uniform sampler3D uN; uniform float uAsp, uLevel, uFull, uT, uLift, uVig, uClear; uniform vec3 uHot; uniform vec2 uPx;
float wv(int i){ return texelFetch(uWave, ivec2(clamp(i, 0, 95), 0), 0).r; }
float wave(float x){ float f = clamp(x, 0., 1.) * 95., t = fract(f); int i = int(floor(f)); float a = wv(i-1), b = wv(i), c = wv(i+1), d = wv(i+2); return b + .5 * t * (c - a + t * (2.*a - 5.*b + 4.*c - d + t * (3.*(b - c) + d - a))); }
float field(vec2 u){ float s = uLevel + wave(u.x); return texture(uField, u).r + clamp((s - u.y) * 15. + .5, 0., 2.4) * step(-.15, uLevel); }
vec3 tone(vec3 c){ c = max(c, 0.); c = c * (1. + c / 5.) / (1. + c * .62); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
float gr(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){ vec2 u = vUv; float gn = (gr(gl_FragCoord.xy + fract(uT) * 61.) - .5) * .022;
 if(uFull > .5){ vec3 c = texture(uSpace, u).rgb; vec4 r = texture(uRock, u); c = mix(mix(c, r.rgb / max(r.a, .001) * .28 + c * .12, r.a), c * (1. - r.a) + r.rgb, uClear); if(uFull > 1.5) { vec3 k = r.rgb / max(r.a, .001); o = vec4(tone(k) * r.a, r.a); return; } vec2 q = u - .5; c *= 1. - uVig * dot(q, q) * .9; o = vec4(tone(c) + gn, 1.); return; }
 float F = field(u), fw = max(fwidth(F), .004), a = smoothstep(.5 - fw, .5 + fw, F); vec4 r = texture(uRock, u);
 vec2 sa = texture(uShade, u + vec2(-.012, .02) * (1. + uLift * 2.2)).rg, sb = texture(uShade2, u + vec2(-.035 / uAsp, .055) * (1. + uLift * 2.)).rg; float shd = clamp(sa.r * .5 * (1. - uLift * .5) + sb.r * .42, 0., .8);
 float lf = smoothstep(.12, 1., field(u + vec2(-.008, .016))) * .3 * step(u.y, 2.); float sh = max(shd, lf);
 vec3 col = vec3(0.); float al = sh; col = r.rgb; al = r.a + (1. - r.a) * sh;
 if(a > .001){ float e = .004; vec2 g = vec2(field(u + vec2(e / uAsp, 0.)) - field(u - vec2(e / uAsp, 0.)), field(u + vec2(0., e)) - field(u - vec2(0., e))); float th = smoothstep(.5, 1.5, F), ed = 1. - th; vec2 gd = -g / max(length(g), .0001) * min(1., length(g) * 14.); vec3 n = normalize(vec3(gd * ed * 1.5, 1.)); vec2 uv2 = u - gd * vec2(1. / uAsp, 1.) * ed * ed * .05; vec3 s = texture(uSpace, uv2).rgb; vec4 rr = texture(uRock, uv2); s = mix(mix(s, rr.rgb / max(rr.a, .001) * .28 + s * .12, rr.a), s * (1. - rr.a) + rr.rgb, uClear);
  vec3 L = normalize(vec3(-.5, .75, .62)); float sp = pow(max(dot(n, normalize(L + vec3(0,0,1.))), 0.), 90.) * smoothstep(.02, .35, ed) * 2.2; float fr = pow(ed, 3.); s *= 1. - .35 * ed; s += uHot * fr * .22 + vec3(.9,.96,1.) * sp + pow(max(dot(n, normalize(vec3(.6,-.7,.4))), 0.), 6.) * ed * uHot * .28; col = mix(col, s, a); al = mix(al, 1., a); }
 vec3 c = al > 0. ? col / max(al, .001) : vec3(0.); float solid = clamp((r.a + a), 0., 1.); if(solid < .999){ c = al > 0. ? col / max(al, .0001) : vec3(0.); }
 o = vec4((tone(c) + gn * a) * al, al); }`;
