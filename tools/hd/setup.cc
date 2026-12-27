// SPDX-License-Identifier: GPL-2.0-or-later
// Self-contained 64-bit setup. No command interpreter, elevated helper,
// registry changes, external unpacker or original game archives.
#define HD_SETUP
#include "unified-cache.cc"
#include <commctrl.h>
#include <shlobj.h>
#include <shobjidl.h>
#include <bcrypt.h>
#include <thread>
#include <atomic>
#include <set>

namespace fs = std::filesystem;
using std::wstring;
namespace {
constexpr UINT finished = WM_APP+3;
constexpr wchar_t title[]=L"Ultima VII HD Remaster";
HWND dialog;
HFONT heading;
Path self, destination, bg, si;
std::thread worker;
std::atomic<bool> cancel{false};
bool testing=false, busy=false, installed=false, test_done=false;
wstring problem;

void require(bool passed,const char* reason="The installer is incomplete or damaged. Copy the setup file again.") {
    if(!passed) throw std::runtime_error(reason);
}
void progress(int value, const wchar_t* label=nullptr) {
    if(cancel) throw std::runtime_error("Installation cancelled.");
    if(label) SetDlgItemTextW(dialog,221,label);
    SendDlgItemMessageW(dialog,220,PBM_SETPOS,value,0);
}
template<class T> T number(const unsigned char* p) {
    T out;
    std::memcpy(&out,p,sizeof(out));
    return out;
}
std::string identity(const Path& folder) {
    const Path dir=folder/L"STATIC";
    for(const auto* f:{L"SHAPES.VGA",L"FACES.VGA",L"MAINSHP.FLX",L"GUMPS.VGA",L"USECODE",L"U7MAP",L"U7CHUNKS"})
        if(!fs::is_regular_file(dir/f))return {};
    std::ifstream source(dir/L"INITGAME.DAT",std::ios::binary);
    unsigned char row[48]{};
    if(!source.seekg(84).read(reinterpret_cast<char*>(row),4))return {};
    auto n=number<uint32_t>(row);
    if(n>65535)return {};
    for(uint32_t i=0;i<n;i++) {
        if(!source.seekg(128+8*i).read(reinterpret_cast<char*>(row),8))return {};
        auto off=number<uint32_t>(row),length=number<uint32_t>(row+4);
        if(length<18 || !off)continue;
        std::memset(row,0,sizeof(row));
        if(!source.seekg(off).read(reinterpret_cast<char*>(row),std::min<uint32_t>(sizeof(row)-1,length)))return {};
        if(!std::memcmp(row,"identity\0",9)){
            std::string name(reinterpret_cast<char*>(row+13));
            return name.substr(0,name.find_first_of("\032\r\n"));
        }
    }
    return {};
}
Path normalize(Path p) {
    if(p.filename().empty())p=p.parent_path();
    if(!_wcsicmp(p.filename().c_str(),L"static"))p=p.parent_path();
    return p;
}
std::string xml(const Path& p){
    std::string s;
    for(char c:p.generic_u8string()) {
        if(c=='&')s+="&amp;";
        else if(c=='<')s+="&lt;";
        else if(c=='>')s+="&gt;";
        else s+=c;
    }
    return s;
}
void write_file(const Path& path,const void* data,size_t len) {
    std::ofstream out(path,std::ios::binary|std::ios::trunc);
    out.write(static_cast<const char*>(data),len);
    out.close();
    require(!!out,"Unable to write a file. Check disk space and folder permissions.");
}
struct Digest {
    BCRYPT_ALG_HANDLE alg=nullptr;
    BCRYPT_HASH_HANDLE hash=nullptr;
    Digest(){
        require(BCryptOpenAlgorithmProvider(&alg,BCRYPT_SHA256_ALGORITHM,nullptr,0)==0);
        require(BCryptCreateHash(alg,&hash,nullptr,0,nullptr,0,0)==0);
    }
    ~Digest(){if(hash)BCryptDestroyHash(hash);if(alg)BCryptCloseAlgorithmProvider(alg,0);}
    void add(Bytes& data){require(BCryptHashData(hash,data.data(),static_cast<ULONG>(data.size()),0)==0);}
    void finish(const Bytes& expected){
        unsigned char got[32];
        require(BCryptFinishHash(hash,got,sizeof(got),0)==0 && !std::memcmp(got,expected.data(),sizeof(got)));
    }
};
void extract(const Path& root){
    std::ifstream input(self,std::ios::binary);
    input.exceptions(std::ios::badbit|std::ios::failbit);
    auto take=[&](size_t count) {
        Bytes v(count);
        input.read(reinterpret_cast<char*>(v.data()),count);return v;
    };
    auto size=fs::file_size(self);
    require(size>48);
    input.seekg(-48,std::ios::end);
    const auto trailer=take(48);
    const auto length=number<uint64_t>(trailer.data()+32);
    require(!std::memcmp(trailer.data()+40,"U7HDPK01",8) && length>0 && length<size-48);
    const auto offset=size-48-length;
    input.seekg(offset);
    Digest digest;
    progress(0,L"Checking installation files...");
    for(uint64_t pos=0;pos<length;){
        auto part=take(std::min<uint64_t>(length-pos,4*1024*1024));
        digest.add(part);pos+=part.size();progress(int(100*pos/length));
    }
    digest.finish(trailer);
    input.seekg(offset);
    std::set<std::string> names;
    std::set<Path> created;
    auto safe=[&](const std::string& name){
        require(!name.empty() && name.size()<240 && name.front()!='/' && name.back()!='/' &&
                name.find_first_not_of("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_. /+-")==std::string::npos &&
                name.find("..")==std::string::npos && name.find("//")==std::string::npos);
        const auto file=root/fs::u8path(name);
        if(created.insert(file.parent_path()).second)fs::create_directories(file.parent_path());
        return file;
    };
    std::unique_ptr<ZSTD_DCtx,decltype(&ZSTD_freeDCtx)> ctx(ZSTD_createDCtx(), ZSTD_freeDCtx);
    require(bool(ctx));
    progress(100,L"Installing the player, sound effects and HD artwork...");
    uint64_t pos=0;
    while(pos<length){
        const auto header=take(8);
        const auto n=number<uint32_t>(header.data()),decoded=number<uint32_t>(header.data()+4);
        pos+=8;
        require(n>0 && pos+n<=length);
        if(decoded==0){
            progress(650,L"Installing cinematics...");
            const auto len=number<uint16_t>(take(2).data());
            const auto chars=take(len);pos+=2+len;
            std::string name(chars.begin(),chars.end());
            require(names.insert(name).second && name.find("cinematics/")==0 && pos+n<=length);
            std::ofstream out(safe(name),std::ios::binary);
            for(uint32_t i=0;i<n;){
                auto part=take(std::min<uint32_t>(n-i,4*1024*1024));
                out.write(reinterpret_cast<char*>(part.data()),part.size());
                i+=part.size();progress(650+int(90*(pos+i)/length));
            }
            out.close();require(!!out,"Unable to write cinematics. Check available space.");
        }else{
            require(n<35*1024*1024 && decoded<=32*1024*1024);
            const auto packed=take(n);
            Bytes block(decoded);
            require(ZSTD_decompressDCtx(ctx.get(),block.data(),decoded,packed.data(),n)==decoded);
            size_t i=0;
            while(i<block.size()){
                require(i+2<=decoded);
                const auto len=number<uint16_t>(&block[i]);i+=2;
                require(i+len+4<=decoded);
                std::string name(reinterpret_cast<char*>(&block[i]),len);i+=len;
                const auto tag=number<uint32_t>(&block[i]);i+=4;
                const auto bytes=tag&0x7fffffff;
                require(i+bytes<=decoded && !names.count(name));
                const auto file=safe(name);
                if(tag&0x80000000){
                    const std::string prior(reinterpret_cast<char*>(block.data()+i),bytes);
                    require(names.count(prior) && fs::copy_file(safe(prior),file));
                }else write_file(file,block.data()+i,bytes);
                names.insert(name);i+=bytes;
                if(!(names.size()%256))progress(100+int(540*std::min<size_t>(names.size(),78000)/78000));
            }
        }
        pos+=n;
    }
    require(pos==length && names.count("Ultima-VII-HD.exe") && names.count("defaults.xml") &&
            names.count("packs/black-gate/alpha1.txt") && names.count("packs/serpent-isle/alpha1.txt"));
}
void install(){
    Path temp;
    bool owned=false;
    try {
        require(bg.is_absolute() && identity(bg)=="FORGE","Choose the Black Gate folder with Forge of Virtue. Check its STATIC folder.");
        require(si.is_absolute() && identity(si)=="SILVER SEED","Choose the Serpent Isle folder with The Silver Seed. Check its STATIC folder.");
        require(destination.is_absolute() && destination.has_filename() && destination.native().size()<=154,
                "Choose a shorter, absolute installation path.");
        require(!fs::exists(destination),"Choose a new installation folder. Setup will not overwrite files or saved games.");
        fs::create_directories(destination.parent_path());
        require(fs::space(destination.parent_path()).available>=8000000000ULL,"At least 8 GB of free space is needed.");
        temp=destination;
        temp+=L".install-"+std::to_wstring(GetCurrentProcessId());
        require(fs::create_directory(temp),"The setup folder is already in use. Choose a different location.");
        owned=true;
        extract(temp);
        {
            std::ifstream file(temp/"defaults.xml",std::ios::binary);
            std::string config((std::istreambuf_iterator<char>(file)),{});
            for(const auto& p : {std::make_pair(std::string("@SERPENT_ISLE@"),si),std::make_pair(std::string("@BLACK_GATE@"),bg)}) {
                const auto at=config.find(p.first);
                require(at!=std::string::npos);
                config.replace(at,p.first.size(),xml(p.second));
            }
            write_file(temp/"exult.cfg",config.data(),config.size());
        }
        fs::remove(temp/"defaults.xml");
        const auto home=fs::current_path();
        try {
            for(bool second:{false,true}) {
                const auto game=second?"serpent-isle":"black-gate";
                for(auto base:{"saves","gamedat"})fs::create_directories(temp/base/game);
                progress(second?865:745,second?L"Preparing Serpent Isle artwork...":L"Preparing The Black Gate artwork...");
                fs::current_path(temp/"packs"/game);
                compile_artwork(second,L"world.hdc");
                fs::current_path(home);
            }
        }catch(...){fs::current_path(home);throw;}
        progress(995,L"Finishing installation...");
        require(MoveFileW(temp.c_str(),destination.c_str())!=0,"Unable to finish. Check folder permissions and choose a new folder.");
        owned=false;
    }catch(const std::exception& err){
        problem=fs::u8path(err.what()).wstring();
        if(owned){
            std::error_code ec;
            fs::remove_all(temp,ec);
            if(ec)problem+=L"\nTemporary files remain in "+temp.wstring();
        }
    }
    PostMessageW(dialog,finished,0,0);
}
Path known(REFKNOWNFOLDERID id){
    PWSTR value=nullptr;
    if(FAILED(SHGetKnownFolderPath(id,0,nullptr,&value)))return {};
    Path p(value);CoTaskMemFree(value);return p;
}
bool shortcut(){
    IShellLinkW* link=nullptr;
    if(FAILED(CoCreateInstance(CLSID_ShellLink,nullptr,CLSCTX_INPROC_SERVER,IID_PPV_ARGS(&link))))return false;
    const Path exe=destination/L"Ultima-VII-HD.exe";
    const auto desktop=known(FOLDERID_Desktop);
    auto dest=desktop/L"Ultima VII HD Remaster.lnk";
    if(fs::exists(dest))dest=desktop/L"Ultima VII HD Remaster - Alpha 1.lnk";
    IPersistFile* file=nullptr;
    bool ok=!desktop.empty() && !fs::exists(dest) && SUCCEEDED(link->SetPath(exe.c_str())) &&
            SUCCEEDED(link->SetWorkingDirectory(destination.c_str())) && SUCCEEDED(link->SetIconLocation(exe.c_str(),0)) &&
            SUCCEEDED(link->QueryInterface(IID_PPV_ARGS(&file))) && SUCCEEDED(file->Save(dest.c_str(),TRUE));
    if(file)file->Release();
    link->Release();return ok;
}
Path discover(bool second){
    const auto name=second?L"Ultima 7 - Serpent Isle":L"Ultima 7";
    for(const auto& base:{known(FOLDERID_ProgramFiles)/L"GOG Galaxy"/L"Games",
                           known(FOLDERID_ProgramFilesX86)/L"GOG Galaxy"/L"Games",
                           Path(L"C:\\GOG Games"),Path(L"D:\\GOG Games"),self.parent_path()}) {
        auto path=base/name;
        if(fs::exists(path/L"STATIC"/L"INITGAME.DAT"))return path;
    }
    return {};
}
Path edit(int id) {
    wchar_t buf[2048]{};GetDlgItemTextW(dialog,id,buf,2048);
    wstring value(buf);
    if(value.size()>1 && value.front()=='"' && value.back()=='"')value=value.substr(1,value.size()-2);
    return Path(value).lexically_normal();
}
void choose(int id) {
    IFileOpenDialog* picker=nullptr;
    if(FAILED(CoCreateInstance(CLSID_FileOpenDialog,nullptr,CLSCTX_INPROC_SERVER,IID_PPV_ARGS(&picker))))return;
    DWORD flags=0;
    picker->GetOptions(&flags);
    picker->SetOptions(flags|FOS_PICKFOLDERS|FOS_FORCEFILESYSTEM|FOS_PATHMUSTEXIST|FOS_DONTADDTORECENT);
    picker->SetTitle(id==203?L"Choose a parent folder for Ultima VII HD Remaster":id==201?
                     L"Select The Black Gate installation":L"Select Serpent Isle installation");
    IShellItem* item=nullptr;
    if(SUCCEEDED(picker->Show(dialog)) && SUCCEEDED(picker->GetResult(&item))){
        PWSTR value=nullptr;
        if(SUCCEEDED(item->GetDisplayName(SIGDN_FILESYSPATH,&value))) {
            auto path=id==203?Path(value)/title:normalize(value);
            SetDlgItemTextW(dialog,id,path.c_str());
            CoTaskMemFree(value);
        }
        item->Release();
    }
    picker->Release();
}
void controls(bool enable){
    for(int id:{201,202,203,211,212,213,214,IDOK})EnableWindow(GetDlgItem(dialog,id),enable);
}
INT_PTR CALLBACK setup(HWND window,UINT msg,WPARAM w,LPARAM l) {
    try {
        if(msg==WM_INITDIALOG){
            dialog=window;
            SendMessageW(window,WM_SETICON,ICON_BIG,reinterpret_cast<LPARAM>(LoadIconW(GetModuleHandleW(nullptr),MAKEINTRESOURCEW(101))));
            LOGFONTW font{};
            GetObjectW(reinterpret_cast<HFONT>(SendMessageW(window,WM_GETFONT,0,0)),sizeof(font),&font);
            font.lfHeight=font.lfHeight*3/2;font.lfWeight=FW_SEMIBOLD;
            heading=CreateFontIndirectW(&font);
            SendDlgItemMessageW(window,120,WM_SETFONT,reinterpret_cast<WPARAM>(heading),TRUE);
            SendDlgItemMessageW(window,220,PBM_SETRANGE32,0,1000);
            if(!testing){
                bg=discover(false);si=discover(true);
                destination=known(FOLDERID_LocalAppData)/title;
                if(fs::exists(destination))destination+=L" - Alpha 1";
            }
            SetDlgItemTextW(window,201,bg.c_str());SetDlgItemTextW(window,202,si.c_str());
            SetDlgItemTextW(window,203,destination.c_str());
            CheckDlgButton(window,214,testing?BST_UNCHECKED:BST_CHECKED);
            if(testing)PostMessageW(window,WM_COMMAND,IDOK,0);
            return TRUE;
        }
        if(msg==WM_CTLCOLORSTATIC && (GetDlgCtrlID(reinterpret_cast<HWND>(l))==120 || GetDlgCtrlID(reinterpret_cast<HWND>(l))==121)){
            SetTextColor(reinterpret_cast<HDC>(w),GetDlgCtrlID(reinterpret_cast<HWND>(l))==120?RGB(19,52,109):RGB(121,81,20));
            SetBkMode(reinterpret_cast<HDC>(w),TRANSPARENT);
            return reinterpret_cast<INT_PTR>(GetSysColorBrush(COLOR_3DFACE));
        }
        if(msg==WM_COMMAND) {
            const auto id=LOWORD(w);
            if(id==IDCANCEL){SendMessageW(window,WM_CLOSE,0,0);return TRUE;}
            if(id==IDOK && installed){
                ShellExecuteW(window,L"open",destination.c_str(),nullptr,nullptr,SW_SHOWNORMAL);
                EndDialog(window,0);return TRUE;
            }
            if(busy||installed)return FALSE;
            if(id>=211 && id<=213){choose(id-10);return TRUE;}
            if(id==IDOK){
                bg=normalize(edit(201));si=normalize(edit(202));destination=edit(203);
                problem.clear();cancel=false;controls(false);
                worker=std::thread(install);
                busy=true;return TRUE;
            }
        }
        if(msg==WM_CLOSE){
            if(busy){
                cancel=true;
                EnableWindow(GetDlgItem(window,IDCANCEL),FALSE);
                SetDlgItemTextW(window,221,L"Cancelling after the current step...");
            }else EndDialog(window,installed?0:1);
            return TRUE;
        }
        if(msg==finished) {
            worker.join();busy=false;
            EnableWindow(GetDlgItem(window,IDCANCEL),TRUE);
            const bool stopped=cancel.exchange(false);
            if(!problem.empty()) {
                if(testing){test_done=true;return TRUE;}
                if(stopped){EndDialog(window,1);return TRUE;}
                MessageBoxW(window,problem.c_str(),title,MB_ICONERROR);
                progress(0,L"Check the folders and try again.");controls(true);return TRUE;
            }
            installed=true;
            if(testing){test_done=true;return TRUE;}
            progress(1000,L"Installed. Open the folder and start Ultima-VII-HD.exe to play.");
            SetDlgItemTextW(window,IDOK,L"Open folder");
            SetDlgItemTextW(window,IDCANCEL,L"Close");
            EnableWindow(GetDlgItem(window,IDOK),TRUE);
            if(IsDlgButtonChecked(window,214)==BST_CHECKED && !shortcut())
                MessageBoxW(window,L"The game installed successfully. A new desktop shortcut could not be created.",title,MB_ICONINFORMATION);
            return TRUE;
        }
    }catch(const std::exception&) {
        if(testing)test_done=true;
        else MessageBoxW(window,L"Cannot access this location. Check your paths and permissions.",title,MB_ICONERROR);
        if(!busy && !installed)controls(true);
    }
    return FALSE;
}
} // namespace
int WINAPI wWinMain(HINSTANCE app,HINSTANCE,PWSTR,int) {
    wchar_t exe[32768]{};
    if(!GetModuleFileNameW(nullptr,exe,32768))return 4;
    self=exe;
    int argc=0;
    auto argv=CommandLineToArgvW(GetCommandLineW(),&argc);
    if(argv && argc==5 && wstring(argv[1])==L"--install-test") {
        testing=true;bg=argv[2];si=argv[3];destination=argv[4];
    }
    if(argv)LocalFree(argv);
    if(FAILED(CoInitializeEx(nullptr,COINIT_APARTMENTTHREADED)))return 5;
    INITCOMMONCONTROLSEX ctrls{sizeof(ctrls),ICC_PROGRESS_CLASS|ICC_STANDARD_CLASSES};
    InitCommonControlsEx(&ctrls);
    INT_PTR result;
    if(testing) {
        // Exercise the same dialog and worker without displaying a window or
        // adding shortcuts. This is used only for isolated install checks.
        HWND window=CreateDialogParamW(app,MAKEINTRESOURCEW(100),nullptr,setup,0);
        if(!window)return 6;
        MSG event{};
        while(!test_done && GetMessageW(&event,nullptr,0,0)>0){
            TranslateMessage(&event);DispatchMessageW(&event);
        }
        result=installed?0:2;
        if(!problem.empty()) {
            DWORD n;
            const auto text=Path(problem).u8string();
            WriteFile(GetStdHandle(STD_ERROR_HANDLE),text.data(),static_cast<DWORD>(text.size()),&n,nullptr);
        }
        DestroyWindow(window);
    }else result=DialogBoxParamW(app,MAKEINTRESOURCEW(100),nullptr,setup,0);
    if(heading)DeleteObject(heading);
    CoUninitialize();
    return static_cast<int>(result);
}
