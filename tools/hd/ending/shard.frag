#version 330
uniform vec3 cam;
uniform float t;
uniform int shadow;
uniform sampler2D randmap;
in vec3 world, N;
in vec2 xy;
in float border, onset, altitude;
flat in float surface;
out vec4 color;
float sat(float x){return clamp(x,0.,1.);}
float gauss(float x){return exp(-x*x);}
float noise(vec2 x){return texture(randmap,x/256.).r;}
void main(){
    if(shadow!=0){
        color=vec4(0,0,.012,.53*exp(-altitude*.012));
        return;
    }
    vec2 p=xy;
    vec3 v=normalize(vec3(cam.xy,-cam.z)-world);
    vec2 e=vec2(138.,215.)-abs(p-vec2(0,-22));
    float edge=min(e.x,e.y);
    vec3 r=reflect(-v,N);
    float a=gauss((r.x-.60)/.11)+gauss((r.x+.58)/.10);
    float grain=noise(p*.47)+.69*noise(p*.11)+.37*noise(p*.035);
    vec3 amber=vec3(1.,.49,.16), moon=vec3(.45,.69,1.);
    float flash=gauss((t-31.49)/.33);
    vec3 obsidian=vec3(.017,.017,.029)+grain*vec3(.004,.007,.011);
    obsidian+=moon*.125*gauss((r.x-r.y*.43+.23+grain*.016)/.109);
    obsidian+=amber*a*.33*gauss((r.y+.102)/.23);
    obsidian+=amber*.125*gauss((r.x-.314+.029*r.y)/.019)*gauss((r.y-.09)/.15);
    obsidian+=moon*.048*pow(abs(r.y),.71);
    obsidian+=moon*gauss(edge/1.12)*(.58+.22*sin(.035*p.y+.02*p.x));
    float catchlight=gauss((p.y+218.-17.1*t+42.*sin(.29*t))/51.);
    obsidian+=moon*(.69*gauss(edge/1.9)+.115*gauss(edge/7.))*catchlight;
    vec3 stone=vec3(.018,.022,.046)+vec3(.041,.046,.067)*grain;
    float spec=max(0.,dot(r,normalize(vec3(-.33,-.34,.89))));
    stone+=moon*(.16*sat(N.y*-.86+.22)+.6*pow(spec,26.)+.028*grain);
    stone+=amber*pow(max(0.,dot(r,normalize(vec3(.91,-.31,-.23)))),31.)*.94;
    if(surface<.5) obsidian=stone*.87;
    float pulse=gauss((t-30.15)/.52);
    float wave=length(p-vec2(7,-34));
    float cracks=smoothstep(30.30,31.15,t-.0019*wave+.09*noise(p*.031));
    vec3 c=mix(obsidian,stone*(surface>.5?.47:.91),onset);
    float shard=exp(-.24*max(0.,t-31.7));
    c+=moon*(flash*.27+cracks*.036*shard)+amber*.17*pulse*gauss(wave/101.);
    if(abs(surface)>.5){
        float width=max(.14,.34*fwidth(border));
        float line=gauss(border/(width+.16*flash));
        c+=(moon*1.32+.12)*cracks*shard*(.6*line+.15*gauss(border/1.66)+.055*gauss(border/5.1));
        c+=moon*line*onset*.17*abs(r.y);
    }
    color=vec4(c,1.);
}
