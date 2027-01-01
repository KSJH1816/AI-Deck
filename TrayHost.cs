using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

class TrayHost : ApplicationContext {
 const string RunKeyPath=@"Software\Microsoft\Windows\CurrentVersion\Run";
 const string RunValueName="AI-Deck";
 const string DashboardUrl="http://127.0.0.1:43820";

 [DllImport("user32.dll",CharSet=CharSet.Auto)]
 static extern bool DestroyIcon(IntPtr handle);

 readonly string baseDir;
 readonly NotifyIcon tray;
 readonly ToolStripMenuItem autoStartItem;
 Process serverProc;
 bool stopping;

 static Icon CreateDeckIcon(){
  using(var bmp=new Bitmap(32,32)){
   using(var g=Graphics.FromImage(bmp)){
    g.SmoothingMode=SmoothingMode.AntiAlias;
    g.Clear(Color.Transparent);
    using(var bg=new SolidBrush(Color.FromArgb(16,17,20)))
     g.FillRectangle(bg,2,2,28,28);
    using(var white=new SolidBrush(Color.FromArgb(242,243,244))){
     g.FillRectangle(white,6,6,8,8);
     g.FillRectangle(white,18,6,8,8);
     g.FillRectangle(white,6,18,8,8);
    }
    using(var accent=new SolidBrush(Color.FromArgb(255,131,63))){
     g.TranslateTransform(22,22);
     g.RotateTransform(14);
     g.FillRectangle(accent,-4,-4,8,8);
    }
   }
   IntPtr hIcon=bmp.GetHicon();
   try{return (Icon)Icon.FromHandle(hIcon).Clone();}
   finally{DestroyIcon(hIcon);}
  }
 }

 static string FindNode(){
  string bundled=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"runtime","node.exe");
  if(File.Exists(bundled))return bundled;
  string pathEnv=Environment.GetEnvironmentVariable("PATH")??"";
  foreach(string dir in pathEnv.Split(Path.PathSeparator)){
   if(string.IsNullOrWhiteSpace(dir))continue;
   try{
    string candidate=Path.Combine(dir.Trim(),"node.exe");
    if(File.Exists(candidate))return candidate;
   }catch{}
  }
  string fallback=Environment.ExpandEnvironmentVariables(@"%ProgramFiles%\nodejs\node.exe");
  return File.Exists(fallback)?fallback:"node.exe";
 }

 static bool IsAutoStartEnabled(){
  try{
   using(var key=Registry.CurrentUser.OpenSubKey(RunKeyPath,false)){
    return key!=null&&key.GetValue(RunValueName)!=null;
   }
  }catch{return false;}
 }

 void ToggleAutoStart(){
  try{
   using(var key=Registry.CurrentUser.OpenSubKey(RunKeyPath,true)){
    if(key==null)return;
    if(IsAutoStartEnabled()){
     key.DeleteValue(RunValueName,false);
     autoStartItem.Checked=false;
    }else{
     key.SetValue(RunValueName,"\""+Application.ExecutablePath+"\" --silent");
     autoStartItem.Checked=true;
    }
   }
  }catch(Exception ex){
   tray.ShowBalloonTip(3000,"AI Deck","Auto-start update failed: "+ex.Message,ToolTipIcon.Warning);
  }
 }

 void OpenDashboard(){
  try{Process.Start(new ProcessStartInfo(DashboardUrl){UseShellExecute=true});}catch{}
 }

 void StopServer(){
  stopping=true;
  try{
   if(serverProc!=null&&!serverProc.HasExited){
    serverProc.Kill();
    serverProc.WaitForExit(3000);
   }
  }catch{}
  try{if(serverProc!=null)serverProc.Dispose();}catch{}
  serverProc=null;
 }

 void StartServer(){
  StopServer();
  stopping=false;
  var psi=new ProcessStartInfo(FindNode(),"server.js"){
   WorkingDirectory=baseDir,
   UseShellExecute=false,
   CreateNoWindow=true,
   WindowStyle=ProcessWindowStyle.Hidden
  };
  serverProc=new Process{StartInfo=psi,EnableRaisingEvents=true};
  serverProc.Exited+=(s,e)=>{
   if(!stopping){
    tray.ShowBalloonTip(3000,"AI Deck","Server exited unexpectedly. Click Restart Server in tray menu.",ToolTipIcon.Warning);
   }
  };
  try{serverProc.Start();}
  catch(Exception ex){
   tray.ShowBalloonTip(4000,"AI Deck","Failed to start node server.js: "+ex.Message,ToolTipIcon.Error);
  }
 }

 void ExitApp(){
  StopServer();
  tray.Visible=false;
  tray.Dispose();
  ExitThread();
 }

 public TrayHost(bool silent){
  baseDir=AppDomain.CurrentDomain.BaseDirectory;
  var menu=new ContextMenuStrip();
  var openItem=new ToolStripMenuItem("Open AI Deck (PC)",null,(s,e)=>OpenDashboard());
  openItem.Font=new Font(openItem.Font,FontStyle.Bold);
  var restartItem=new ToolStripMenuItem("Restart Server",null,(s,e)=>{
   StartServer();
   tray.ShowBalloonTip(2000,"AI Deck","Server restarted.",ToolTipIcon.Info);
  });
  autoStartItem=new ToolStripMenuItem("Start with Windows",null,(s,e)=>ToggleAutoStart()){
   Checked=IsAutoStartEnabled()
  };
  var exitItem=new ToolStripMenuItem("Exit AI Deck",null,(s,e)=>ExitApp());
  menu.Items.AddRange(new ToolStripItem[]{openItem,restartItem,new ToolStripSeparator(),autoStartItem,new ToolStripSeparator(),exitItem});

  tray=new NotifyIcon{
   Icon=CreateDeckIcon(),
   Text="AI Deck — Local AI & PC Dashboard",
   ContextMenuStrip=menu,
   Visible=true
  };
  tray.DoubleClick+=(s,e)=>OpenDashboard();

  StartServer();
  if(!silent){
   var t=new System.Windows.Forms.Timer{Interval=900};
   t.Tick+=(s,e)=>{t.Stop();t.Dispose();OpenDashboard();};
   t.Start();
  }
 }

 [STAThread]
 static void Main(string[] args){
  bool created;
  using(var mutex=new Mutex(true,"Local\\AI-Deck-Tray-v1",out created)){
   bool silent=Array.Exists(args,a=>a=="--silent");
   if(!created){
    if(!silent){try{Process.Start(new ProcessStartInfo(DashboardUrl){UseShellExecute=true});}catch{}}
    return;
   }
   Application.EnableVisualStyles();
   Application.SetCompatibleTextRenderingDefault(false);
   Application.Run(new TrayHost(silent));
  }
 }
}
