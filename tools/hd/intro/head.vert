#version 330
in vec3 vertex;
uniform float clock;
uniform vec3 pose,placement;
uniform vec4 mouth,lids;
out vec2 st;
out vec3 world;
out vec3 original;
flat out int part;
const vec2 mid=vec2(561.,670.);
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float mound(vec2 p,vec2 c,vec2 r){
    vec2 d=(p-c)/r;
    return exp(-dot(d,d));
}
mat2 rotate(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
    part=int(vertex.z+.5);
    vec2 base=vertex.xy;
    st=base;
    float x=base.x-561., y=base.y;
    vec2 right=vec2(abs(x),y);
    float jaw=mouth.x;
    float seal=mouth.y;
    float roundness=mouth.z;
    float tension=mouth.w;
    float side=sign(x);
    float u=abs(x)/372.;
    float aperture=1.-min(1.,u*u);
    float attachment=smoothstep(0.,.16,aperture);
    float corners=smoothstep(.4,1.,u)*attachment;
    float speech=lids.w;
    float lid=clamp(lids.x,0.,1.);
    float brow=lids.y;
    float down=lids.z;
    float eye=exp(-sq((abs(x)-207.)/149.));
    // Sculpt the frontal cranium, temporal hollows and projecting planes.
    float skull=1.-sq(x/559.)-sq((y-549.)/599.);
    float z=154.+245.*sqrt(max(0.,skull));
    z+=83.*mound(right,vec2(250.,331.),vec2(255.,108.));
    z-=111.*mound(right,vec2(212.,441.),vec2(179.,58.));
    z+=69.*mound(right,vec2(369.,542.),vec2(161.,104.));
    z-=135.*mound(right,vec2(442.,720.),vec2(127.,136.));
    z+=158.*mound(right,vec2(0.,552.),vec2(68.,123.));
    z+=98.*mound(right,vec2(0.,595.),vec2(67.,55.));
    z+=51.*mound(right,vec2(81.,574.),vec2(33.,52.));
    float muzzle=476.-132.*pow(min(1.42,u),2.)-41.*sq((y-860.)/238.);
    float chin=121.+323.*sqrt(max(0.,1.-sq(x/401.)-sq((y-1065.)/360.)));
    float lip=exp(-sq((y-900.)/185.));
    z=mix(z,muzzle,mound(right,vec2(0.,818.),vec2(511.,204.))*smoothstep(609.,701.,y));
    z=mix(z,chin,smoothstep(920.,1180.,y));
    vec3 p=vec3(x,y,z);
    float browSeam=410.+14.*exp(-sq(x/156.))+7.*sat((abs(x)-350.)/170.);
    if(part==0){
        float expression=eye*(brow*(-33.+.115*(abs(x)-212.))+16.*down-4.*speech+5.*side*sin(.85*clock));
        float closure=(1.-lid)*110.*exp(-pow(abs((abs(x)-208.)/142.),4.));
        float forehead=smoothstep(180.,405.,y);
        p.y+=forehead*expression+closure*smoothstep(325.,414.,y);
        p.z+=forehead*(29.+24.*eye)+.17*closure;
        p.y+=2.1*smoothstep(385.,410.,y);
    }
    if(part==1){
        // Extend the eye socket under the brow, independently of the cheek.
        float tuck=1.-smoothstep(410.,502.,y);
        p.y-=tuck*(12.+61.*eye);
        p.z-=25.*tuck;
        float squint=mound(right,vec2(234.,528.),vec2(161.,97.));
        p.y-=squint*(7.*tension+4.*speech);
        float flare=mound(right,vec2(85.,577.),vec2(65.,40.));
        p.x+=side*3.7*speech*flare;
        p.z+=5.*speech*flare;
    }
    if(part<=2 && part>0){
        float line=part==1?807.+71.*min(1.,pow(u,1.86)):1000.-122.*min(1.,pow(u,2.25));
        float w=exp(-sq((y-line)/(part==1?112.:108.)));
        float lift=9.*tension+11.*speech+side*4.*sin(clock*.48);
        // The lip boundaries project in front of both dental arches.
        p.z=mix(p.z,muzzle+19.+32.*roundness,w);
        float stretch=(.077*tension-.189*roundness)*w*attachment;
        p.x+=x*stretch*(1.-u*.59);
        p.y-=w*corners*lift;
        float thick=93.*seal+12.*roundness-7.*jaw;
        if(part==1){
            p.y+=w*aperture*(thick-7.*tension);
        }else{
            p.y-=w*aperture*(thick*.86+7.);
        }
        p.z+=17.*w*roundness+10.*sin(3.14*aperture)*w;
    }
    if(part==3 || part==4){
        // The upper arch is fixed to the skull. The lower rotates with the jaw.
        p.z=398.-105.*u*u+6.*cos(x*.043);
        if(part==4){
            p.z-=23.;
            float root=1000.-122.*min(1.,pow(u,2.25));
            float baseGum=smoothstep(root-29.,root+9.,y);
            p.y+=baseGum*45.;
            st.y-=baseGum*12.;
        }
    }
    if(part==2 || part==4){
        // Rotation about the temporomandibular joint.
        float weight=part==4?1.:mix(attachment,1.,smoothstep(884.,1100.,y));
        vec2 hinge=vec2(737.,28.);
        vec2 swung=rotate((.121-.413*jaw)*weight)*(p.yz-hinge)+hinge;
        p.yz=swung;
    }
    if(part==5){
        // Join both moving lip edges with a concave inner cheek. Recess
        // the throat behind both dental arches, including on broad vowels.
        float height=(y-733.)/375.;
        float lift=corners*(9.*tension+11.*speech+side*4.*sin(clock*.48));
        float thick=93.*seal+12.*roundness-7.*jaw;
        float high=807.+71.*min(1.,pow(u,1.86));
        float low=1000.-122.*min(1.,pow(u,2.25));
        float zlip=495.-132.*u*u+49.*roundness+10.*sin(3.14*aperture);
        vec2 a=vec2(high-lift+aperture*(thick-7.*tension)-4.,zlip-41.*sq((high-860.)/238.));
        vec2 b=vec2(low-lift-aperture*(thick*.86+7.)+4.,zlip-41.*sq((low-860.)/238.));
        vec2 hinge=vec2(737.,28.);
        b=rotate((.121-.413*jaw)*mix(attachment,1.,smoothstep(884.,1100.,low)))*(b-hinge)+hinge;
        p.x+=x*(.077*tension-.189*roundness)*attachment*(1.-u*.59);
        p.yz=mix(a,b,height);
        p.z-=7.+(313.-210.*u*u)*sqrt(max(0.,4.*height*(1.-height)))*attachment;
    }
    original=p;
    p.y-=mid.y;
    p.z-=288.;
    p.xz=rotate(pose.x)*p.xz;
    p.yz=rotate(pose.y)*p.yz;
    p.xy=rotate(pose.z)*p.xy;
    world=p;
    // Perspective camera. The nose crosses the glass plane first.
    float w=1.-p.z/3250.;
    vec2 raster=vec2(1.125,2.)*(p.xy*placement.z/1391.+placement.xy*w);
    gl_Position=vec4(raster,-p.z/870.,w);
}
