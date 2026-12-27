#version 330
in vec3 pos,normal;
in vec2 labels,tex;
uniform mat4 joint[24];
uniform mat3 axes;
uniform vec3 eye;
uniform float clock,lens;
out vec3 point,n,local;
out vec2 st;
flat out int mat;
void main(){
    mat=int(labels.x+.5);
    int obj=int(labels.y+.5);
    local=pos;
    st=tex;
    if(mat==17) local.z-=sin(st.y*3.14159)*(.089*sin(8.*clock+5.*st.x)+.035*sin(13.*clock+st.y*7.));
    if(mat==19) local.x+=.36*st.x*sin(9.*clock-st.x*8.-st.y);
    if(mat==2 && pos.y<.84) local.z+=.022*sin(3.*clock+pos.x*7.)*(.84-pos.y);
    point=(joint[obj]*vec4(local,1)).xyz;
    vec3 a=joint[obj][0].xyz, b=joint[obj][1].xyz, c=joint[obj][2].xyz;
    n=normalize(mat3(cross(b,c),cross(c,a),cross(a,b))*normal);
    vec3 p=axes*(point-eye);
    gl_Position=vec4(p.xy*vec2(1.125,-2.)*lens,1.0002*p.z-.085,p.z);
}
