using System;
using System.IO;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.Collections.Generic;
using System.Management;
using System.Net.NetworkInformation;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Windows.Forms;
class DeckAction {
 // Core Audio COM methods must follow the native interface order.
 [ComImport,Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
 class DeviceEnumerator {}
 [ComImport,Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface Devices {
  void EnumAudioEndpoints();
  void GetDefaultAudioEndpoint(int flow,int role,out Device device);
 }
 [ComImport,Guid("D666063F-1587-4E43-81F1-B948E807363F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface Device {
  void Activate(ref Guid id,int context,IntPtr parameters,[MarshalAs(UnmanagedType.IUnknown)] out object result);
 }
 [ComImport,Guid("5CDF2C82-841E-4546-9722-0CF74078229A"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface EndpointVolume {
  void RegisterControlChangeNotify();
  void UnregisterControlChangeNotify();
  void GetChannelCount();
  void SetMasterVolumeLevel();
  void SetMasterVolumeLevelScalar(float level,IntPtr context);
  void GetMasterVolumeLevel();
  void GetMasterVolumeLevelScalar(out float level);
  void SetChannelVolumeLevel();
  void SetChannelVolumeLevelScalar();
  void GetChannelVolumeLevel();
  void GetChannelVolumeLevelScalar();
  void SetMute([MarshalAs(UnmanagedType.Bool)] bool mute,IntPtr context);
  void GetMute([MarshalAs(UnmanagedType.Bool)] out bool mute);
 }
 [ComImport,Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface IAudioSessionManager2 {
  void GetAudioSessionControl();
  void GetSimpleAudioVolume();
  void GetSessionEnumerator(out IAudioSessionEnumerator sessionEnum);
 }
 [ComImport,Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface IAudioSessionEnumerator {
  void GetCount(out int count);
  void GetSession(int index,[MarshalAs(UnmanagedType.IUnknown)] out object session);
 }
 [ComImport,Guid("bfb7ff88-7239-4fc9-8fa2-07c950be9c6d"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface IAudioSessionControl2 {
  void GetState(out int state);
  void GetDisplayName([MarshalAs(UnmanagedType.LPWStr)] out string name);
  void SetDisplayName();
  void GetIconPath();
  void SetIconPath();
  void GetGroupingParam();
  void SetGroupingParam();
  void RegisterAudioSessionNotification();
  void UnregisterAudioSessionNotification();
  void GetSessionIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string id);
  void GetSessionInstanceIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string id);
  void GetProcessId(out uint pid);
  [PreserveSig] int IsSystemSoundsSession();
 }
 [ComImport,Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface ISimpleAudioVolume {
  void SetMasterVolume(float level,IntPtr context);
  void GetMasterVolume(out float level);
  void SetMute([MarshalAs(UnmanagedType.Bool)] bool mute,IntPtr context);
  void GetMute([MarshalAs(UnmanagedType.Bool)] out bool mute);
 }
 static EndpointVolume GetRenderVolume(){
  Device device;
  ((Devices)new DeviceEnumerator()).GetDefaultAudioEndpoint(0,0,out device);
  object obj;
  Guid iid=typeof(EndpointVolume).GUID;
  device.Activate(ref iid,23,IntPtr.Zero,out obj);
  return (EndpointVolume)obj;
 }
 static IAudioSessionManager2 GetSessionManager(){
  Device device;
  ((Devices)new DeviceEnumerator()).GetDefaultAudioEndpoint(0,0,out device);
  object obj;
  Guid iid=typeof(IAudioSessionManager2).GUID;
  device.Activate(ref iid,23,IntPtr.Zero,out obj);
  return (IAudioSessionManager2)obj;
 }
 static string CleanAppName(string procName){
  if(string.IsNullOrWhiteSpace(procName))return "App";
  string low=procName.ToLowerInvariant();
  if(low=="chrome")return "Chrome";
  if(low=="msedge")return "Edge";
  if(low=="whale")return "Whale";
  if(low=="brave")return "Brave";
  if(low=="firefox")return "Firefox";
  if(low=="discord")return "Discord";
  if(low=="spotify")return "Spotify";
  if(low=="kakaotalk")return "KakaoTalk";
  if(low=="obs64"||low=="obs32")return "OBS Studio";
  if(low=="code")return "VS Code";
  if(low=="steam"||low=="steamwebhelper")return "Steam";
  return procName;
 }
 static int AudioList(){
  var master=GetRenderVolume();
  float mVol;
  bool mMute;
  master.GetMasterVolumeLevelScalar(out mVol);
  master.GetMute(out mMute);
  var sessions=new List<string>();
  var seenPids=new HashSet<uint>();
  try{
   var mgr=GetSessionManager();
   IAudioSessionEnumerator enumerator;
   mgr.GetSessionEnumerator(out enumerator);
   int count;
   enumerator.GetCount(out count);
   for(int i=0;i<count;i++){
    try{
     object raw;
     enumerator.GetSession(i,out raw);
     var ctl=raw as IAudioSessionControl2;
     var vol=raw as ISimpleAudioVolume;
     if(ctl==null||vol==null)continue;
     int state;
     ctl.GetState(out state);
     if(state==2)continue; // Expired
     if(ctl.IsSystemSoundsSession()==0)continue;
     uint pid;
     ctl.GetProcessId(out pid);
     if(pid==0||seenPids.Contains(pid))continue;
     string pname=null;
     try{using(var pr=Process.GetProcessById((int)pid)){pname=pr.ProcessName;}}catch{}
     if(string.IsNullOrEmpty(pname))continue;
     seenPids.Add(pid);
     float v;
     bool mu;
     vol.GetMasterVolume(out v);
     vol.GetMute(out mu);
     int pct=Math.Min(100,Math.Max(0,(int)Math.Round(v*100f)));
     sessions.Add("{\"pid\":"+pid+",\"name\":\""+EscapeJson(CleanAppName(pname))+"\",\"process\":\""+EscapeJson(pname)+"\",\"volume\":"+pct+",\"muted\":"+(mu?"true":"false")+",\"active\":"+(state==1?"true":"false")+"}");
    }catch{}
   }
  }catch{}
  int mPct=Math.Min(100,Math.Max(0,(int)Math.Round(mVol*100f)));
  Console.Write("{\"master\":{\"volume\":"+mPct+",\"muted\":"+(mMute?"true":"false")+"},\"sessions\":["+string.Join(",",sessions)+"]}");
  return 0;
 }
 static int AudioMaster(string arg){
  var master=GetRenderVolume();
  if(arg=="mute"){master.SetMute(true,IntPtr.Zero);return 0;}
  if(arg=="unmute"){master.SetMute(false,IntPtr.Zero);return 0;}
  int pct;
  if(!int.TryParse(arg,out pct)||pct<0||pct>100)return 2;
  master.SetMasterVolumeLevelScalar(pct/100f,IntPtr.Zero);
  if(pct>0)master.SetMute(false,IntPtr.Zero);
  return 0;
 }
 static int AudioApp(string pidStr,string arg){
  uint targetPid;
  if(!uint.TryParse(pidStr,out targetPid)||targetPid==0)return 2;
  var mgr=GetSessionManager();
  IAudioSessionEnumerator enumerator;
  mgr.GetSessionEnumerator(out enumerator);
  int count;
  enumerator.GetCount(out count);
  bool found=false;
  for(int i=0;i<count;i++){
   try{
    object raw;
    enumerator.GetSession(i,out raw);
    var ctl=raw as IAudioSessionControl2;
    var vol=raw as ISimpleAudioVolume;
    if(ctl==null||vol==null)continue;
    uint pid;
    ctl.GetProcessId(out pid);
    if(pid!=targetPid)continue;
    if(arg=="mute")vol.SetMute(true,IntPtr.Zero);
    else if(arg=="unmute")vol.SetMute(false,IntPtr.Zero);
    else{
     int pct;
     if(!int.TryParse(arg,out pct)||pct<0||pct>100)return 2;
     vol.SetMasterVolume(pct/100f,IntPtr.Zero);
     if(pct>0)vol.SetMute(false,IntPtr.Zero);
    }
    found=true;
   }catch{}
  }
  return found?0:1;
 }
 static int NetAndProcs(){
  long rx=0,tx=0;
  try{
   foreach(var ni in NetworkInterface.GetAllNetworkInterfaces()){
    if(ni.OperationalStatus!=OperationalStatus.Up)continue;
    if(ni.NetworkInterfaceType==NetworkInterfaceType.Loopback||ni.NetworkInterfaceType==NetworkInterfaceType.Tunnel)continue;
    try{
     var st=ni.GetIPv4Statistics();
     rx+=st.BytesReceived;
     tx+=st.BytesSent;
    }catch{}
   }
  }catch{}
  var procList=new List<KeyValuePair<long,string>>();
  try{
   var byName=new Dictionary<string,long>(StringComparer.OrdinalIgnoreCase);
   foreach(var p in Process.GetProcesses()){
    try{
     string n=p.ProcessName;
     if(string.IsNullOrEmpty(n)||n=="Idle"||n=="System"||n=="Memory Compression")continue;
     long mem=p.WorkingSet64;
     long cur;
     byName[n]=(byName.TryGetValue(n,out cur)?cur:0)+mem;
    }catch{}finally{try{p.Dispose();}catch{}}
   }
   foreach(var kv in byName)procList.Add(new KeyValuePair<long,string>(kv.Value,kv.Key));
   procList.Sort((a,b)=>b.Key.CompareTo(a.Key));
  }catch{}
  var topJson=new List<string>();
  int limit=Math.Min(6,procList.Count);
  for(int i=0;i<limit;i++){
   long mb=(long)Math.Round(procList[i].Key/1048576.0);
   topJson.Add("{\"name\":\""+EscapeJson(procList[i].Value)+"\",\"ramMb\":"+mb+"}");
  }
  Console.Write("{\"rxBytes\":"+rx+",\"txBytes\":"+tx+",\"procs\":["+string.Join(",",topJson)+"]}");
  return 0;
 }
 static int ActiveWindow(){
  IntPtr hwnd=GetForegroundWindow();
  if(hwnd==IntPtr.Zero){Console.Write("{\"process\":\"\"}");return 0;}
  int pid=0;
  GetWindowThreadProcessId(hwnd,out pid);
  string pname="";
  if(pid>0){
   try{using(var pr=Process.GetProcessById(pid)){pname=pr.ProcessName??"";}}catch{}
  }
  Console.Write("{\"process\":\""+EscapeJson(pname)+"\"}");
  return 0;
 }
 static int NowPlaying(){
  string foundApp=null,foundTitle=null;
  int bestPrio=99;
  EnumWindows(delegate(IntPtr window, IntPtr data){
   if(!IsWindowVisible(window))return true;
   int len=GetWindowTextLength(window);
   if(len<=2||len>220)return true;
   int pid=0;
   GetWindowThreadProcessId(window,out pid);
   if(pid<=0)return true;
   string pname="";
   try{using(var pr=Process.GetProcessById(pid)){pname=(pr.ProcessName??"").ToLowerInvariant();}}catch{return true;}
   var sb=new StringBuilder(len+2);
   GetWindowText(window,sb,sb.Capacity);
   string title=sb.ToString().Trim();
   if(string.IsNullOrEmpty(title))return true;
   if(pname=="spotify"){
    if(title!="Spotify"&&title!="Spotify Free"&&title!="Spotify Premium"&&title.Contains(" - ")){
     if(1<bestPrio){bestPrio=1;foundApp="Spotify";foundTitle=title;}
    }
   }else if(pname=="melon"||pname=="applemusic"||pname=="foobar2000"||pname=="vlc"||pname=="potplayermini64"){
    if(title.Length>3&&title.ToLowerInvariant()!=pname){
     if(2<bestPrio){bestPrio=2;foundApp=CleanAppName(pname);foundTitle=title;}
    }
   }else if(pname=="chrome"||pname=="msedge"||pname=="whale"||pname=="brave"||pname=="firefox"){
    string[] tags=new string[]{" - YouTube Music"," - YouTube"," - Twitch"," - 치지직"," - CHZZK"," - Netflix"," - Melon"," - 멜론"};
    foreach(string tag in tags){
     int idx=title.IndexOf(tag,StringComparison.OrdinalIgnoreCase);
     if(idx>0){
      string clean=title.Substring(0,idx).Trim();
      // Strip leading notification count like "(1) "
      if(clean.StartsWith("(")){int rp=clean.IndexOf(')');if(rp>0&&rp<6)clean=clean.Substring(rp+1).Trim();}
      if(clean.Length>1&&3<bestPrio){bestPrio=3;foundApp=tag.Trim(' ','-');foundTitle=clean;}
      break;
     }
    }
   }
   return bestPrio>1;
  },IntPtr.Zero);
  if(foundTitle!=null){
   if(foundTitle.Length>80)foundTitle=foundTitle.Substring(0,80);
   Console.Write("{\"app\":\""+EscapeJson(foundApp)+"\",\"title\":\""+EscapeJson(foundTitle)+"\"}");
  }else{
   Console.Write("{}");
  }
  return 0;
 }
 static int GetClipboardText(){
  string text="";
  var t=new Thread(()=>{
   try{if(Clipboard.ContainsText())text=Clipboard.GetText()??"";}catch{}
  });
  t.SetApartmentState(ApartmentState.STA);
  t.Start();
  t.Join(2000);
  if(text.Length>4000)text=text.Substring(0,4000);
  Console.Write(Convert.ToBase64String(Encoding.UTF8.GetBytes(text)));
  return 0;
 }
 static int Microphone(bool? requested){
  Device device;
  ((Devices)new DeviceEnumerator()).GetDefaultAudioEndpoint(1,0,out device);
  object obj;
  Guid iid=typeof(EndpointVolume).GUID;
  device.Activate(ref iid,23,IntPtr.Zero,out obj);
  var volume=(EndpointVolume)obj;
  bool muted;
  volume.GetMute(out muted);
  if(requested.HasValue && requested.Value!=muted){
   volume.SetMute(requested.Value,IntPtr.Zero);
   volume.GetMute(out muted);
   if(muted!=requested.Value)return 1;
  }
  Console.Write(muted?"muted":"live");
  return 0;
 }
 static int Protect(bool encrypt){
  byte[] input=Convert.FromBase64String(Console.In.ReadToEnd());
  var scope=DataProtectionScope.CurrentUser;
  byte[] result=encrypt?ProtectedData.Protect(input,null,scope):ProtectedData.Unprotect(input,null,scope);
  Console.Write(Convert.ToBase64String(result));
  return 0;
 }
 static bool ReadMonitorTemp(string ns, out double? cpuTemp, out double? gpuTemp){
  cpuTemp=null; gpuTemp=null;
  int cpuPriority=99, gpuPriority=99;
  try{
   using(var searcher=new ManagementObjectSearcher(ns, "SELECT Name, Identifier, Value FROM Sensor WHERE SensorType='Temperature'")){
    foreach(ManagementObject obj in searcher.Get()){
     object vObj=obj["Value"];
     if(vObj==null)continue;
     double v=Convert.ToDouble(vObj);
     if(v<=1||v>=130)continue;
     string name=(obj["Name"]??"").ToString();
     string id=(obj["Identifier"]??"").ToString().ToLowerInvariant();
     string nl=name.ToLowerInvariant();
     if(id.Contains("cpu")||nl.Contains("cpu")||nl.Contains("tctl")||nl.Contains("tdie")){
      int p=nl.Contains("tctl")||nl.Contains("tdie")||nl.Contains("package")?1:nl.Contains("average")||nl=="core (tctl/tdie)"?2:nl.Contains("core")?3:4;
      if(p<cpuPriority){cpuPriority=p;cpuTemp=v;}
     }else if(id.Contains("gpu")||nl.Contains("gpu")){
      int p=nl.Contains("core")?1:nl.Contains("hot spot")?3:2;
      if(p<gpuPriority){gpuPriority=p;gpuTemp=v;}
     }
    }
   }
  }catch{}
  return cpuTemp.HasValue||gpuTemp.HasValue;
 }
 static double? ReadWindowsThermalZone(){
  try{
   double best=0;
   using(var searcher=new ManagementObjectSearcher(@"root\CIMV2", "SELECT Temperature FROM Win32_PerfFormattedData_Counters_ThermalZoneInformation")){
    foreach(ManagementObject obj in searcher.Get()){
     object vObj=obj["Temperature"];
     if(vObj==null)continue;
     double k=Convert.ToDouble(vObj);
     double c=k-273.15;
     if(c>=5&&c<=125&&c>best)best=c;
    }
   }
   if(best>0)return best;
  }catch{}
  try{
   double best=0;
   using(var searcher=new ManagementObjectSearcher(@"root\WMI", "SELECT CurrentTemperature FROM MSAcpi_ThermalZoneTemperature")){
    foreach(ManagementObject obj in searcher.Get()){
     object vObj=obj["CurrentTemperature"];
     if(vObj==null)continue;
     double c=(Convert.ToDouble(vObj)/10.0)-273.15;
     if(c>=5&&c<=125&&c>best)best=c;
    }
   }
   if(best>0)return best;
  }catch{}
  return null;
 }
 static int CpuTemp(){
  double? cpu=null, gpu=null;
  string source=null;
  if(ReadMonitorTemp(@"root\LibreHardwareMonitor", out cpu, out gpu)){
   source="LibreHardwareMonitor";
  }else if(ReadMonitorTemp(@"root\OpenHardwareMonitor", out cpu, out gpu)){
   source="OpenHardwareMonitor";
  }else{
   cpu=ReadWindowsThermalZone();
   if(cpu.HasValue)source="ThermalZone";
  }
  var parts=new System.Collections.Generic.List<string>();
  if(cpu.HasValue)parts.Add("\"cpu\":"+Math.Round(cpu.Value,1).ToString(System.Globalization.CultureInfo.InvariantCulture));
  if(gpu.HasValue)parts.Add("\"gpu\":"+Math.Round(gpu.Value,1).ToString(System.Globalization.CultureInfo.InvariantCulture));
  if(source!=null)parts.Add("\"source\":\""+source+"\"");
  Console.Write("{"+string.Join(",",parts)+"}");
  return 0;
 }
 static string EscapeJson(string s){
  return (s??"").Replace("\\","\\\\").Replace("\"","\\\"");
 }
 static int GpuFallback(){
  string name=null;
  double? vramGb=null;
  double loadSum=0;
  bool hasLoad=false;
  try{
   using(var searcher=new ManagementObjectSearcher(@"root\CIMV2","SELECT Name, AdapterRAM FROM Win32_VideoController")){
    foreach(ManagementObject obj in searcher.Get()){
     string n=(obj["Name"]??"").ToString().Trim();
     if(string.IsNullOrEmpty(n)||n.IndexOf("Basic Display",StringComparison.OrdinalIgnoreCase)>=0)continue;
     if(name==null||n.IndexOf("NVIDIA",StringComparison.OrdinalIgnoreCase)>=0||n.IndexOf("Radeon",StringComparison.OrdinalIgnoreCase)>=0||n.IndexOf("Arc",StringComparison.OrdinalIgnoreCase)>=0){
      name=n;
      object ramObj=obj["AdapterRAM"];
      if(ramObj!=null){
       double bytes=Convert.ToDouble(ramObj);
       if(bytes>0)vramGb=Math.Round(bytes/1073741824.0,1);
      }
     }
    }
   }
  }catch{}
  try{
   using(var searcher=new ManagementObjectSearcher(@"root\CIMV2","SELECT Name, UtilizationPercentage FROM Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine")){
    foreach(ManagementObject obj in searcher.Get()){
     string n=(obj["Name"]??"").ToString();
     if(n.IndexOf("engtype_3D",StringComparison.OrdinalIgnoreCase)<0)continue;
     object u=obj["UtilizationPercentage"];
     if(u!=null){loadSum+=Convert.ToDouble(u);hasLoad=true;}
    }
   }
  }catch{}
  var parts=new System.Collections.Generic.List<string>();
  if(name!=null)parts.Add("\"name\":\""+EscapeJson(name)+"\"");
  if(hasLoad)parts.Add("\"load\":"+Math.Min(100,Math.Max(0,(int)Math.Round(loadSum))));
  if(vramGb.HasValue)parts.Add("\"vramTotalGb\":"+vramGb.Value.ToString(System.Globalization.CultureInfo.InvariantCulture));
  Console.Write("{"+string.Join(",",parts)+"}");
  return 0;
 }
 static string WorkspaceDir(){
  string envDir=Environment.GetEnvironmentVariable("AI_DECK_WORKSPACE");
  if(!string.IsNullOrWhiteSpace(envDir)&&Directory.Exists(envDir))return envDir.TrimEnd(Path.DirectorySeparatorChar);
  return AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar);
 }
 static string FindOnPath(string fileName){
  string pathEnv=Environment.GetEnvironmentVariable("PATH")??"";
  foreach(string dir in pathEnv.Split(Path.PathSeparator)){
   if(string.IsNullOrWhiteSpace(dir))continue;
   try{
    string full=Path.Combine(dir.Trim(),fileName);
    if(File.Exists(full))return full;
   }catch{}
  }
  return null;
 }
 static string FindExisting(params string[] candidates){
  foreach(string raw in candidates){
   if(string.IsNullOrWhiteSpace(raw))continue;
   string expanded=Environment.ExpandEnvironmentVariables(raw);
   if(File.Exists(expanded))return expanded;
  }
  return null;
 }
 static int OpenCustomUrl(string raw){
  Uri uri;
  if(!Uri.TryCreate(raw,UriKind.Absolute,out uri))return 2;
  if(uri.Scheme!=Uri.UriSchemeHttp&&uri.Scheme!=Uri.UriSchemeHttps)return 2;
  return Open(uri.AbsoluteUri);
 }
 static int OpenCustomPath(string raw){
  if(string.IsNullOrWhiteSpace(raw))return 2;
  string full=Path.GetFullPath(Environment.ExpandEnvironmentVariables(raw.Trim()));
  if(Directory.Exists(full))return Open(full);
  if(File.Exists(full)){
   string ext=Path.GetExtension(full).ToLowerInvariant();
   if(ext==".exe"||ext==".lnk")return Open(full);
  }
  return 2;
 }
 [DllImport("user32.dll")] static extern IntPtr OpenInputDesktop(uint flags, bool inherit, uint access);
 [DllImport("user32.dll")] static extern bool CloseDesktop(IntPtr desktop);
 [DllImport("user32.dll")] static extern bool GetUserObjectInformation(IntPtr h, int index, System.Text.StringBuilder name,int size,out int needed);
 [DllImport("user32.dll")] static extern void keybd_event(byte key, byte scan, uint flags, UIntPtr extra);
 delegate bool WindowVisitor(IntPtr window, IntPtr data);
 [DllImport("user32.dll")] static extern bool EnumWindows(WindowVisitor visitor, IntPtr data);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
 [DllImport("user32.dll")] static extern bool IsIconic(IntPtr window);
 [DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr window, int cmd);
 [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr window);
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window, out int pid);
 [DllImport("user32.dll")] static extern int GetClassName(IntPtr window, System.Text.StringBuilder name, int size);
 [DllImport("user32.dll")] static extern int GetWindowTextLength(IntPtr window);
 [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr window, StringBuilder text, int maxCount);

 static int OpenCode(){
  // Walk the desktop in Z order so multiple workspaces keep their current contents.
  var codePids=new System.Collections.Generic.HashSet<int>();
  foreach(var p in Process.GetProcessesByName("Code")){
   using(p){codePids.Add(p.Id);}
  }
  IntPtr target=IntPtr.Zero;
  EnumWindows(delegate(IntPtr window, IntPtr data){
   int pid;
   GetWindowThreadProcessId(window,out pid);
   if(!codePids.Contains(pid)||!IsWindowVisible(window)||GetWindowTextLength(window)==0)return true;
   var cls=new System.Text.StringBuilder(128);
   GetClassName(window,cls,cls.Capacity);
   if(cls.ToString()!="Chrome_WidgetWin_1")return true;
   target=window;
   return false;
  },IntPtr.Zero);
  if(target!=IntPtr.Zero){
   if(IsIconic(target))ShowWindowAsync(target,9);
   SetForegroundWindow(target);
   for(int i=0;i<20;i++){
    if(GetForegroundWindow()==target&&!IsIconic(target))return 0;
    System.Threading.Thread.Sleep(40);
   }
   return 3;
  }
  string exe=FindExisting(
   @"%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe",
   @"%ProgramFiles%\Microsoft VS Code\Code.exe",
   @"%ProgramFiles(x86)%\Microsoft VS Code\Code.exe"
  )??FindOnPath("Code.exe");
  if(exe==null)return 1;
  string folder=WorkspaceDir();
  Process.Start(exe,"--reuse-window \""+folder+"\"");
  return 0;
 }
 [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
 [DllImport("user32.dll")] static extern bool LockWorkStation();
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]
 static extern uint PrivateExtractIcons(string lpszFile,int nIconIndex,int cxIcon,int cyIcon,IntPtr[] phicon,uint[] piconid,uint nIcons,uint flags);
 [DllImport("user32.dll")] static extern bool DestroyIcon(IntPtr hIcon);

 static string FindWildcardExe(string baseDir,string subPattern,string relExe){
  string expanded=Environment.ExpandEnvironmentVariables(baseDir);
  if(!Directory.Exists(expanded))return null;
  try{
   string[] dirs=Directory.GetDirectories(expanded,subPattern);
   Array.Sort(dirs);
   for(int i=dirs.Length-1;i>=0;i--){
    string exe=Path.Combine(dirs[i],relExe);
    if(File.Exists(exe))return exe;
   }
  }catch{}
  return null;
 }
 static string ResolveAppIconExe(string key){
  switch(key){
   case "code":
    return FindExisting(@"%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe",@"%ProgramFiles%\Microsoft VS Code\Code.exe",@"%ProgramFiles(x86)%\Microsoft VS Code\Code.exe")??FindOnPath("Code.exe");
   case "cursorapp":
    return FindExisting(@"%LOCALAPPDATA%\Programs\cursor\Cursor.exe",@"%ProgramFiles%\cursor\Cursor.exe")??FindOnPath("Cursor.exe");
   case "visualstudio":
    return FindExisting(
     @"%ProgramFiles%\Microsoft Visual Studio\2022\Community\Common7\IDE\devenv.exe",
     @"%ProgramFiles%\Microsoft Visual Studio\2022\Professional\Common7\IDE\devenv.exe",
     @"%ProgramFiles%\Microsoft Visual Studio\2022\Enterprise\Common7\IDE\devenv.exe",
     @"%ProgramFiles%\Microsoft Visual Studio\18\Community\Common7\IDE\devenv.exe"
    );
   case "jetbrains":
    return FindExisting(@"%LOCALAPPDATA%\JetBrains\Toolbox\bin\jetbrains-toolbox.exe");
   case "androidstudio":
    return FindExisting(@"%ProgramFiles%\Android\Android Studio\bin\studio64.exe",@"%LOCALAPPDATA%\Programs\Android Studio\bin\studio64.exe");
   case "docker":
    return FindExisting(@"%ProgramFiles%\Docker\Docker\Docker Desktop.exe");
   case "figma":
    return FindExisting(@"%LOCALAPPDATA%\Figma\Figma.exe");
   case "postman":
    return FindExisting(@"%LOCALAPPDATA%\Postman\Postman.exe");
   case "obs":
    return FindExisting(@"%ProgramFiles%\obs-studio\bin\64bit\obs64.exe");
   case "blender":
    return FindWildcardExe(@"%ProgramFiles%\Blender Foundation","Blender*","blender.exe");
   case "unreal":
    return FindExisting(@"%ProgramFiles(x86)%\Epic Games\Launcher\Portal\Binaries\Win64\EpicGamesLauncher.exe",@"%ProgramFiles%\Epic Games\Launcher\Portal\Binaries\Win64\EpicGamesLauncher.exe");
   case "spotify":
    return FindExisting(@"%APPDATA%\Spotify\Spotify.exe");
   case "ghdesktop":
    return FindExisting(@"%LOCALAPPDATA%\GitHubDesktop\GitHubDesktop.exe");
   case "chrome":
    return FindExisting(@"%ProgramFiles%\Google\Chrome\Application\chrome.exe",@"%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe",@"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe");
   case "edge":
    return FindExisting(@"%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe",@"%ProgramFiles%\Microsoft\Edge\Application\msedge.exe");
   case "whale":
    return FindExisting(@"%ProgramFiles%\Naver\Naver Whale\Application\whale.exe",@"%ProgramFiles(x86)%\Naver\Naver Whale\Application\whale.exe",@"%LOCALAPPDATA%\Naver\Naver Whale\Application\whale.exe");
   case "brave":
    return FindExisting(@"%ProgramFiles%\BraveSoftware\Brave-Browser\Application\brave.exe",@"%LOCALAPPDATA%\BraveSoftware\Brave-Browser\Application\brave.exe");
   case "steam":
    return FindExisting(@"%ProgramFiles(x86)%\Steam\steam.exe",@"%ProgramFiles%\Steam\steam.exe");
   case "battlenet":
    return FindExisting(@"%ProgramFiles(x86)%\Battle.net\Battle.net Launcher.exe",@"%ProgramFiles%\Battle.net\Battle.net Launcher.exe");
   case "riot":
    return FindExisting(@"C:\Riot Games\Riot Client\RiotClientServices.exe",@"%ProgramFiles%\Riot Games\Riot Client\RiotClientServices.exe");
   case "telegram":
    return FindExisting(@"%APPDATA%\Telegram Desktop\Telegram.exe",@"%LOCALAPPDATA%\Telegram Desktop\Telegram.exe",@"%ProgramFiles%\Telegram Desktop\Telegram.exe");
   case "obsidian":
    return FindExisting(@"%LOCALAPPDATA%\Programs\obsidian\Obsidian.exe",@"%LOCALAPPDATA%\Obsidian\Obsidian.exe",@"%ProgramFiles%\Obsidian\Obsidian.exe");
   case "word":
    return FindExisting(@"%ProgramFiles%\Microsoft Office\root\Office16\WINWORD.EXE",@"%ProgramFiles(x86)%\Microsoft Office\root\Office16\WINWORD.EXE");
   case "excel":
    return FindExisting(@"%ProgramFiles%\Microsoft Office\root\Office16\EXCEL.EXE",@"%ProgramFiles(x86)%\Microsoft Office\root\Office16\EXCEL.EXE");
   case "ppt":
    return FindExisting(@"%ProgramFiles%\Microsoft Office\root\Office16\POWERPNT.EXE",@"%ProgramFiles(x86)%\Microsoft Office\root\Office16\POWERPNT.EXE");
   case "hwp":
    return FindWildcardExe(@"%ProgramFiles(x86)%\Hnc","Office*","HOffice120\\Bin\\Hwp.exe")??FindWildcardExe(@"%ProgramFiles(x86)%\Hnc","HOffice*","Bin\\Hwp.exe")??FindWildcardExe(@"%ProgramFiles%\Hnc","HOffice*","Bin\\Hwp.exe");
   case "photoshop":
    return FindWildcardExe(@"%ProgramFiles%\Adobe","Adobe Photoshop*","Photoshop.exe");
   case "premiere":
    return FindWildcardExe(@"%ProgramFiles%\Adobe","Adobe Premiere Pro*","Adobe Premiere Pro.exe");
   case "kakao":
    return FindExisting(@"%ProgramFiles%\Kakao\KakaoTalk\KakaoTalk.exe",@"%ProgramFiles(x86)%\Kakao\KakaoTalk\KakaoTalk.exe",@"%LOCALAPPDATA%\Kakao\KakaoTalk\KakaoTalk.exe");
   case "unity":
    return FindExisting(@"%ProgramFiles%\Unity Hub\Unity Hub.exe",@"%ProgramFiles(x86)%\Unity Hub\Unity Hub.exe");
   case "agy":
    return FindExisting(@"%LOCALAPPDATA%\Programs\antigravity\Antigravity.exe",@"%ProgramFiles%\Antigravity\Antigravity.exe")??FindOnPath("Antigravity.exe");
   case "discord":
    return FindWildcardExe(@"%LOCALAPPDATA%\Discord","app-*","Discord.exe")??FindExisting(@"%LOCALAPPDATA%\Discord\Update.exe");
   case "chatapp":
    return FindExisting(@"%LOCALAPPDATA%\Programs\ChatGPT\ChatGPT.exe");
   case "tasks":
    return Path.Combine(Environment.SystemDirectory,"Taskmgr.exe");
   default:
    return null;
  }
 }
 static int ExtractIconPng(string target,string outPath,bool isKey){
  string path=isKey?ResolveAppIconExe(target):Environment.ExpandEnvironmentVariables(target??"");
  if(string.IsNullOrWhiteSpace(path)||!File.Exists(path))return 1;
  IntPtr[] icons=new IntPtr[1];
  uint[] ids=new uint[1];
  uint count=PrivateExtractIcons(path,0,64,64,icons,ids,1,0);
  if(count==0||icons[0]==IntPtr.Zero)count=PrivateExtractIcons(path,0,48,48,icons,ids,1,0);
  if(count>0&&icons[0]!=IntPtr.Zero){
   try{
    using(var ico=Icon.FromHandle(icons[0]))
    using(var bmp=ico.ToBitmap()){
     bmp.Save(outPath,ImageFormat.Png);
     return 0;
    }
   }finally{DestroyIcon(icons[0]);}
  }
  try{
   using(var ico=Icon.ExtractAssociatedIcon(path)){
    if(ico==null)return 1;
    using(var bmp=ico.ToBitmap()){
     bmp.Save(outPath,ImageFormat.Png);
     return 0;
    }
   }
  }catch{return 1;}
 }
 static int Win(byte key,bool shift=false){
  foreach(int modifier in new int[]{16,17,18,91,92})
   if(GetAsyncKeyState(modifier)<0)return 1;
  uint flags=key>=37&&key<=40?1u:0u;
  keybd_event(91,0,1,UIntPtr.Zero);
  if(shift)keybd_event(16,0,0,UIntPtr.Zero);
  keybd_event(key,0,flags,UIntPtr.Zero);
  keybd_event(key,0,flags|2,UIntPtr.Zero);
  if(shift)keybd_event(16,0,2,UIntPtr.Zero);
  keybd_event(91,0,3,UIntPtr.Zero);
  return 0;
 }
 static byte MapVirtualKey(string name){
  if(string.IsNullOrEmpty(name))return 0;
  string k=name.Trim().ToUpperInvariant();
  if(k.Length==1){
   char ch=k[0];
   if((ch>='A'&&ch<='Z')||(ch>='0'&&ch<='9'))return (byte)ch;
  }
  if(k.StartsWith("F")&&k.Length<=3){
   int fn;
   if(int.TryParse(k.Substring(1),out fn)&&fn>=1&&fn<=12)return (byte)(0x6F+fn);
  }
  switch(k){
   case "ENTER":return 0x0D;
   case "TAB":return 0x09;
   case "SPACE":return 0x20;
   case "ESC":case "ESCAPE":return 0x1B;
   case "BACKSPACE":return 0x08;
   case "DELETE":case "DEL":return 0x2E;
   case "INSERT":return 0x2D;
   case "HOME":return 0x24;
   case "END":return 0x23;
   case "PAGEUP":return 0x21;
   case "PAGEDOWN":return 0x22;
   case "LEFT":return 0x25;
   case "UP":return 0x26;
   case "RIGHT":return 0x27;
   case "DOWN":return 0x28;
   case "MINUS":return 0xBD;
   case "EQUAL":return 0xBB;
   case "BRACKETLEFT":return 0xDB;
   case "BRACKETRIGHT":return 0xDD;
   case "BACKSLASH":return 0xDC;
   case "SEMICOLON":return 0xBA;
   case "QUOTE":return 0xDE;
   case "COMMA":return 0xBC;
   case "PERIOD":return 0xBE;
   case "SLASH":return 0xBF;
   case "BACKQUOTE":return 0xC0;
   default:return 0;
  }
 }
 static int SendHotkey(string combo){
  if(string.IsNullOrWhiteSpace(combo))return 2;
  bool ctrl=false,shift=false,alt=false,win=false;
  byte mainKey=0;
  foreach(string raw in combo.Split('+')){
   string p=raw.Trim().ToUpperInvariant();
   if(p=="CTRL"||p=="CONTROL")ctrl=true;
   else if(p=="SHIFT")shift=true;
   else if(p=="ALT")alt=true;
   else if(p=="WIN"||p=="META")win=true;
   else{
    byte vk=MapVirtualKey(p);
    if(vk==0||mainKey!=0)return 2;
    mainKey=vk;
   }
  }
  if(mainKey==0)return 2;
  if(ctrl&&alt&&mainKey==0x2E)return 2; // Block Ctrl+Alt+Del
  foreach(int modifier in new int[]{16,17,18,91,92})
   if(GetAsyncKeyState(modifier)<0)return 1;
  uint ext=(mainKey>=0x21&&mainKey<=0x2E)?1u:0u;
  if(win)keybd_event(0x5B,0,1,UIntPtr.Zero);
  if(ctrl)keybd_event(0x11,0,0,UIntPtr.Zero);
  if(alt)keybd_event(0x12,0,0,UIntPtr.Zero);
  if(shift)keybd_event(0x10,0,0,UIntPtr.Zero);
  keybd_event(mainKey,0,ext,UIntPtr.Zero);
  keybd_event(mainKey,0,ext|2,UIntPtr.Zero);
  if(shift)keybd_event(0x10,0,2,UIntPtr.Zero);
  if(alt)keybd_event(0x12,0,2,UIntPtr.Zero);
  if(ctrl)keybd_event(0x11,0,2,UIntPtr.Zero);
  if(win)keybd_event(0x5B,0,3,UIntPtr.Zero);
  return 0;
 }
 static int PasteText(bool autoPaste){
  string b64=Console.In.ReadToEnd().Trim();
  if(string.IsNullOrEmpty(b64))return 2;
  string text=Encoding.UTF8.GetString(Convert.FromBase64String(b64));
  if(text.Length==0||text.Length>4000)return 2;
  bool ok=false;
  var t=new Thread(()=>{
   try{Clipboard.SetText(text);ok=true;}catch{}
  });
  t.SetApartmentState(ApartmentState.STA);
  t.Start();
  t.Join(2000);
  if(!ok)return 1;
  if(autoPaste){
   Thread.Sleep(50);
   SendHotkey("Ctrl+V");
  }
  return 0;
 }
 static int Open(string target){
  Process.Start(new ProcessStartInfo(Environment.ExpandEnvironmentVariables(target)){UseShellExecute=true});
  return 0;
 }
 static int ShellFolder(string target){
  Process.Start(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows),"explorer.exe"),"shell:"+target);
  return 0;
 }
 static int Main(string[] args) {
  try {
   Console.OutputEncoding=Encoding.UTF8;
   if(args[0]=="protect"||args[0]=="unprotect")return Protect(args[0]=="protect");
   if(args[0]=="cpu-temp")return CpuTemp();
   if(args[0]=="gpu-fallback")return GpuFallback();
   if(args[0]=="net-procs")return NetAndProcs();
   if(args[0]=="extract-icon"&&args.Length==3)return ExtractIconPng(args[1],args[2],true);
   if(args[0]=="extract-file-icon"&&args.Length==3)return ExtractIconPng(args[1],args[2],false);
   var h=OpenInputDesktop(0,false,0x101);
   if(h==IntPtr.Zero)return 1;
   var name=new System.Text.StringBuilder(128);
   int used;
   bool ok=GetUserObjectInformation(h,2,name,128,out used);
   CloseDesktop(h);
   if(!ok||!name.ToString().Equals("Default",StringComparison.OrdinalIgnoreCase))return 1;
   byte key;
   switch(args[0]){
    case "check":return 0;
    case "timer":return 0;
    case "active-window":return ActiveWindow();
    case "now-playing":return NowPlaying();
    case "audio-list":return AudioList();
    case "audio-master":
     if(args.Length!=2)return 2;
     return AudioMaster(args[1]);
    case "audio-app":
     if(args.Length!=3)return 2;
     return AudioApp(args[1],args[2]);
    case "get-clipboard":return GetClipboardText();
    case "mic-status":return Microphone(null);
    case "mic":
     if(args.Length!=2 || (args[1]!="mute"&&args[1]!="unmute"))return 2;
     return Microphone(args[1]=="mute");
    case "calc":Process.Start(Path.Combine(Environment.SystemDirectory,"calc.exe"));return 0;
    case "note":Process.Start(Path.Combine(Environment.SystemDirectory,"notepad.exe"));return 0;
    case "folder":Process.Start(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows),"explorer.exe"));return 0;
    case "code":return OpenCode();
    case "custom-url":
     if(args.Length!=2)return 2;
     return OpenCustomUrl(args[1]);
    case "custom-path":
     if(args.Length!=2)return 2;
     return OpenCustomPath(args[1]);
    case "hotkey":
     if(args.Length!=2)return 2;
     return SendHotkey(args[1]);
    case "paste-text":
     return PasteText(args.Length>1&&args[1]=="paste");
    case "cursorapp":
    case "visualstudio":
    case "jetbrains":
    case "androidstudio":
    case "docker":
    case "figma":
    case "postman":
    case "obs":
    case "blender":
    case "unreal":
    case "spotify":
    case "ghdesktop":
    case "chrome":
    case "edge":
    case "whale":
    case "brave":
    case "steam":
    case "battlenet":
    case "riot":
    case "telegram":
    case "obsidian":
    case "word":
    case "excel":
    case "ppt":
    case "hwp":
    case "photoshop":
    case "premiere":
     string appExe=ResolveAppIconExe(args[0]);
     if(appExe!=null)return Open(appExe);
     if(args[0]=="figma")return Open("https://www.figma.com/");
     if(args[0]=="postman")return Open("https://web.postman.co/");
     if(args[0]=="spotify")return Open("https://open.spotify.com/");
     if(args[0]=="telegram")return Open("https://web.telegram.org/");
     if(args[0]=="word")return Open("https://www.office.com/launch/word");
     if(args[0]=="excel")return Open("https://www.office.com/launch/excel");
     if(args[0]=="ppt")return Open("https://www.office.com/launch/powerpoint");
     return 1;
    case "xbox":return Open("xbox:");
    case "clockapp":return Open("ms-clock:");
    case "recycle":return ShellFolder("RecycleBinFolder");
    case "lockpc":return LockWorkStation()?0:1;
    case "netflix":return Open("https://www.netflix.com/");
    case "ytmusic":return Open("https://music.youtube.com/");
    case "chzzk":return Open("https://chzzk.naver.com/");
    case "twitch":return Open("https://www.twitch.tv/");
    case "disney":return Open("https://www.disneyplus.com/");
    case "melon":return Open("https://www.melon.com/");
    case "instagram":return Open("https://www.instagram.com/");
    case "xtwitter":return Open("https://x.com/");
    case "reddit":return Open("https://www.reddit.com/");
    case "threads":return Open("https://www.threads.net/");
    case "coupang":return Open("https://www.coupang.com/");
    case "gdocs":return Open("https://docs.google.com/");
    case "gsheets":return Open("https://sheets.google.com/");
    case "canva":return Open("https://www.canva.com/");
    case "gitlab":return Open("https://gitlab.com/");
    case "vercel":return Open("https://vercel.com/dashboard");
    case "cloudflare":return Open("https://dash.cloudflare.com/");
    case "supabase":return Open("https://supabase.com/dashboard");
    case "firebase":return Open("https://console.firebase.google.com/");
    case "aws":return Open("https://console.aws.amazon.com/");
    case "linear":return Open("https://linear.app/");
    case "huggingface":return Open("https://huggingface.co/");
    case "localhost":return Open("http://localhost:3000/");
    case "palette":return SendHotkey("Ctrl+Shift+P");
    case "build":return SendHotkey("Ctrl+Shift+B");
    case "debug":return SendHotkey("F5");
    case "devtools":return SendHotkey("F12");
    case "cliphist":return Win(86);
    case "reopentab":return SendHotkey("Ctrl+Shift+T");
    case "undo":return SendHotkey("Ctrl+Z");
    case "savekey":return SendHotkey("Ctrl+S");
    case "kakao":
     string kakao=FindExisting(
      @"%ProgramFiles%\Kakao\KakaoTalk\KakaoTalk.exe",
      @"%ProgramFiles(x86)%\Kakao\KakaoTalk\KakaoTalk.exe",
      @"%LOCALAPPDATA%\Kakao\KakaoTalk\KakaoTalk.exe"
     );
     return kakao!=null?Open(kakao):1;
    case "unity":
     string hub=FindExisting(@"%ProgramFiles%\Unity Hub\Unity Hub.exe",@"%ProgramFiles(x86)%\Unity Hub\Unity Hub.exe");
     return hub!=null?Open(hub):ShellFolder(@"AppsFolder\UnityTechnologies.UnityHub_2vrhnee42bhxm!UnityHub");
    case "chatapp":
     string gptExe=FindExisting(@"%LOCALAPPDATA%\Programs\ChatGPT\ChatGPT.exe");
     if(gptExe!=null)return Open(gptExe);
     try{return ShellFolder(@"AppsFolder\OpenAI.Codex_2p2nqsd0c76g0!App");}catch{return Open("https://chatgpt.com/");}
    case "agy":
     string agyExe=FindExisting(@"%LOCALAPPDATA%\Programs\antigravity\Antigravity.exe",@"%ProgramFiles%\Antigravity\Antigravity.exe")??FindOnPath("Antigravity.exe");
     return agyExe!=null?Open(agyExe):1;
    case "terminal":
     string wt=FindExisting(@"%LOCALAPPDATA%\Microsoft\WindowsApps\wt.exe")??FindOnPath("wt.exe");
     return wt!=null?Open(wt):Open(Path.Combine(Environment.SystemDirectory,@"WindowsPowerShell\v1.0\powershell.exe"));
    case "tasks":return Open(Path.Combine(Environment.SystemDirectory,"Taskmgr.exe"));
    case "paint":return Open("ms-paint:");
    case "discord":
     string discUpdate=FindExisting(@"%LOCALAPPDATA%\Discord\Update.exe");
     if(discUpdate!=null){Process.Start(discUpdate,"--processStart Discord.exe");return 0;}
     string discLnk=FindExisting(
      @"%APPDATA%\Microsoft\Windows\Start Menu\Programs\Discord Inc\Discord.lnk",
      @"%ProgramData%\Microsoft\Windows\Start Menu\Programs\Discord Inc\Discord.lnk"
     );
     return discLnk!=null?Open(discLnk):Open("https://discord.com/app");
    case "project":return Open(WorkspaceDir());
    case "desktop":return Open(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory));
    case "downloads":return ShellFolder("Downloads");
    case "docs":return Open(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments));
    case "music":return Open(Environment.GetFolderPath(Environment.SpecialFolder.MyMusic));
    case "pictures":return Open(Environment.GetFolderPath(Environment.SpecialFolder.MyPictures));
    case "movies":return Open(Environment.GetFolderPath(Environment.SpecialFolder.MyVideos));
    case "computer":return ShellFolder("MyComputerFolder");
    case "recent":return ShellFolder("Recent");
    case "showdesk":return Win(68);
    case "overview":return Win(9);
    case "left":return Win(37);
    case "right":return Win(39);
    case "max":return Win(38);
    case "min":return Win(40);
    case "capture":return Win(83,true);
    case "emoji":return Win(190);
    case "search":return Win(83);
    case "settings":return Open("ms-settings:");
    case "display":return Open("ms-settings:display");
    case "storage":return Open("ms-settings:storagesense");
    case "network":return Open("ms-settings:network-status");
    case "sound":return Open("ms-settings:sound");
    case "mixer":return Open("ms-settings:apps-volume");
    case "bluetooth":return Open("ms-settings:bluetooth");
    case "power":return Open("ms-settings:powersleep");
    case "updates":return Open("ms-settings:windowsupdate");
    case "mouse":return Open("ms-settings:mousetouchpad");
    case "chat":return Open("https://chatgpt.com/");
    case "claude":return Open("https://claude.ai/");
    case "gemini":return Open("https://gemini.google.com/");
    case "perplexity":return Open("https://www.perplexity.ai/");
    case "studio":return Open("https://aistudio.google.com/");
    case "notebook":return Open("https://notebooklm.google.com/");
    case "github":return Open("https://github.com/");
    case "npm":return Open("https://www.npmjs.com/");
    case "stack":return Open("https://stackoverflow.com/");
    case "mdn":return Open("https://developer.mozilla.org/");
    case "google":return Open("https://www.google.com/");
    case "youtube":return Open("https://www.youtube.com/");
    case "gmail":return Open("https://mail.google.com/");
    case "slack":return Open("https://app.slack.com/");
    case "teams":return Open("https://teams.microsoft.com/");
    case "meet":return Open("https://meet.google.com/");
    case "drive":return Open("https://drive.google.com/");
    case "calendar":return Open("https://calendar.google.com/");
    case "naver":return Open("https://www.naver.com/");
    case "map":return Open("https://map.naver.com/");
    case "translate":return Open("https://translate.google.com/");
    case "notion":return Open("https://www.notion.so/");
    case "prev":key=177;break;
    case "stopmedia":key=178;break;
    case "play":key=179;break;
    case "next":key=176;break;
    case "mute":key=173;break;
    case "up":key=175;break;
    case "down":key=174;break;
    default:return 2;
   }
   keybd_event(key,0,0,UIntPtr.Zero);
   keybd_event(key,0,2,UIntPtr.Zero);
   return 0;
  }catch{return 1;}
 }
}
