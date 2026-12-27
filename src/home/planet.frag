precision highp float;
uniform float time;
uniform sampler2D field;
in vec3 surface;
uniform float longitude;
uniform mat4 globeToLocal;
out vec4 frag;

mat2 rotate(float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c, s, -s, c);
}

// A pair of noise slices gives continuous 3D textures even at the poles.
float noise3(vec3 p) {
  vec3 cell = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  vec2 uv = cell.xy + vec2(37.,17.)*cell.z + f.xy;
  vec2 n = texture(field, (uv+.5)/256.).rg;
  return mix(n.r, n.g, f.z);
}
float terrain(vec3 p) {
  float h = 0., weight = .51;
  for (int i=0; i<7; ++i) {
    h += weight * noise3(p);
    p = p.yzx * 2.073 + 12.41;
    weight *= .501;
  }
  return h;
}

void main() {
  vec3 n = normalize(surface);
  vec3 p = mat3(globeToLocal) * n;
  p.xy = rotate(-.36)*p.xy;
  p.yz = rotate(-.13)*p.yz;
  p.xz = rotate(longitude+.28)*p.xz;
  float year = time*.15707963+.24*sin(time*.31);
  float winter = .5-.5*cos(year-1.57);
  float autumn = pow(max(0.,-cos(year)),3.);
  float spring = max(0.,cos(year));
  vec3 sun = normalize(vec3(-.61+.32*sin(time*.17),.55+.09*cos(year),.72+.34*sin(time*.19)));
  float light = dot(n,sun);
  float day = smoothstep(-.2,.3,light);
  float rim = pow(max(0.,1.-abs(n.z)),2.2);

  // Oblique, folded mineral strata. The fracture network glows on the night side.
  vec3 warp = vec3(noise3(p*2.),noise3(p*2.+6.1),noise3(p*2.4-3.2))-.5;
  vec3 q = p + .38*warp;
  float belt = q.y + .22*sin(4.*q.x+2.*q.z);
  vec3 plates = q*vec3(1.91,3.15,2.38) + vec3(1.6,4.,3.);
  float h = terrain(plates);
  float folds = terrain(q*5.6+vec3(2.,8.,6.));
  float ridge = abs(folds-.485);
  float shelf = h+.056*sin(belt*14.+folds*7.)-.05*ridge;
  float coast = smoothstep(.492,.505,shelf);
  float shallows = smoothstep(.365,.503,shelf);
  float dust = noise3(q*81.);
  float moisture = .72*noise3(q*2.4+11.)+.28*folds;
  float arid = 1.-smoothstep(.29,.44,moisture+.095*abs(p.y));
  float fault = exp(-ridge*18.);
  float hills = smoothstep(.53,.73,shelf);
  float peaks = hills*(.48+.52*fault);
  float frost = smoothstep(.94,1.09,abs(p.y)*.63+winter*.61+peaks*.87+dust*.05);
  float basalt = smoothstep(.32,.64,peaks);
  float cliffs = smoothstep(.17,.44,hills)*arid;

  // Deep water, luminous banks and fine wave fronts just off the beach.
  vec3 ocean = mix(vec3(.026,.14,.44),vec3(.065,.44,.78),smoothstep(.12,.46,shelf));
  ocean = mix(ocean,vec3(.15,.85,.89),shallows*shallows);
  float wave = cos(340.*shelf+folds*11.-1.9*time);
  ocean += vec3(.28,.38,.27)*smoothstep(.44,.5,shelf)*(.52+.48*wave);
  float glitter = pow(max(0.,dot(reflect(-sun,n),vec3(0,0,1))),48.);
  ocean += vec3(.94,.86,.66)*glitter*(.24+.28*dust);

  // The same greens, coral sandstone and pale summits as the game's floating islands.
  float canopy = smoothstep(.39,.61,moisture+.26*(folds-.5)+.12*(dust-.5));
  vec3 meadow = mix(vec3(.62,.78,.27),vec3(.48,.84,.33),spring);
  vec3 trees = mix(vec3(.09,.49,.29),vec3(.04,.33,.23),hills);
  vec3 plants = mix(meadow,trees,canopy);
  plants = mix(plants,vec3(.94,.59,.16),autumn*(.24+.54*canopy));
  float strata = .5+.5*cos(shelf*88.+folds*15.+5.*belt);
  vec3 canyon = mix(vec3(.79,.18,.06),vec3(1.,.52,.14),strata);
  vec3 land = mix(plants,vec3(.98,.7,.32),arid*.72);
  land = mix(land,canyon,max(cliffs,arid*.76));
  land = mix(land,vec3(.43,.51,.57),basalt*(1.-arid));
  land = mix(land,vec3(.99,.85,.54),1.-smoothstep(.502,.518,shelf));
  float snowpack = smoothstep(.86,1.03,winter*.49 + abs(p.y)*.66 + (folds-.48)*.46);
  land = mix(land,vec3(.85,.95,1.),max(frost,snowpack));

  // Smooth grass, textured forest and stepped, more strongly lit dry ridgelines.
  float relief = shelf*.32 + peaks*.16 + .026*cliffs*strata + .014*dust*canopy;
  float slope = clamp((-dFdx(relief)+dFdy(relief))*9.,-.34,.28);
  land *= .96+slope+.105*dust;
  vec3 albedo = mix(ocean,land,coast);
  vec3 lit = albedo*(vec3(.35,.37,.46)+vec3(.78,.72,.63)*max(light,0.));
  vec3 night = vec3(.025,.052,.14)+albedo*vec3(.13,.25,.32);
  vec3 color = mix(night,lit,day);
  float vein = exp(-ridge*135.)*smoothstep(.53,.65,shelf);
  color += vec3(1.,.42,.09)*vein*(.12+.85*(1.-day))*(.92+.08*sin(time*2.+p.x*7.));
  color += vec3(.04,.64,.73)*exp(-abs(shelf-.494)*115.)*(1.-day);

  // The upper atmosphere circulates at a different speed and curls around a polar storm.
  vec3 air = p;
  air.xz = rotate(.031*time+.24*sin(air.y*7.+time*.13))*air.xz;
  float vortex=length(air.xy-vec2(.28,.34));
  air.xy=rotate(3.9*exp(-vortex*6.))*(air.xy-vec2(.28,.34))+vec2(.28,.34);
  vec3 flow = air*vec3(3.3,8.4,4.) + vec3(2.1,time*.048,4.);
  float cloudField = terrain(flow+vec3(.43*noise3(flow.zxy),.47*noise3(flow),0.));
  float rain = smoothstep(.37,.85,.5+.5*sin(time*.62));
  float cloud = smoothstep(.5-rain*.04,.81,cloudField);
  vec3 vapor = mix(vec3(.19,.26,.51),vec3(1.,.964,.91),smoothstep(-.23,.79,light));
  float thunder = pow(max(0.,cos(time*3.2)),27.) * rain * smoothstep(.69,.82,cloudField);
  color = mix(color, vapor, cloud*.62) + thunder*vec3(.59,.75,1.);
  color += mix(vec3(.12,.39,.92),vec3(.61,.84,1.),day)*rim;
  color += vec3(.4,.8,.77)*pow(max(0.,1.-abs(n.z)),5.);
  frag = vec4(color,1.);
}
