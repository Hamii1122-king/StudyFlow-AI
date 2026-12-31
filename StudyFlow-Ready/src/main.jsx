import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity, ArrowRight, ArrowUpRight, Bell, BrainCircuit, Camera, Database,
  BookOpen, CalendarDays, Check, CheckCircle2, FileText, GraduationCap, LayoutDashboard,
  ListTodo, LogOut, Menu, MoreHorizontal, Plus, Search, Send, Settings,
  Pencil, Sparkles, Target, Timer, X, Zap
} from 'lucide-react';
import './style.css';
import './polish.css';
import './colorway.css';
import studyflowLogo from './studyflow-logo.svg';
import studyIllustration from './study-illustration.svg';
import './theme-switch.css';
import './database-motion.css';
import './brand-palette.css';
import { api } from './config/api.js';

const initialTasks = [
  { id: 1, title: 'Review database normalization', subject: 'Database Systems', due: 'Today  4:00 PM', priority: 'High', done: false },
  { id: 2, title: 'Complete ML lab exercise', subject: 'Machine Learning', due: 'Today  6:30 PM', priority: 'Medium', done: false },
  { id: 3, title: 'Read chapter 4 notes', subject: 'Data Structures', due: 'Tomorrow  10:00 AM', priority: 'Low', done: true },
];
const nav = [
  { group: 'WORKSPACE', items: [['Overview', LayoutDashboard], ['AI Study Coach', BrainCircuit], ['My timetable', CalendarDays], ['Tasks & assignments', ListTodo], ['Exam planner', GraduationCap]] },
  { group: 'LEARNING', items: [['My subjects', BookOpen], ['My notes', FileText], ['Focus room', Timer], ['Progress', Activity], ['Settings', Settings]] },
];
const initialSchedule = [
  { time: '09:00', day: 'Mon', title: 'Database Systems', detail: 'Normalization  Chapter 4', color: 'purple', length: '60 min' },
  { time: '11:30', day: 'Mon', title: 'Machine Learning', detail: 'Supervised learning practice', color: 'cyan', length: '45 min' },
  { time: '14:00', day: 'Mon', title: 'Data Structures', detail: 'Binary trees revision', color: 'orange', length: '50 min' },
  { time: '16:30', day: 'Mon', title: 'Break & recap', detail: 'Review today progress', color: 'green', length: '20 min' },
];
const initialExams = [
  { id: 1, subject: 'Database Systems', date: '2026-12-19', color: 'purple' },
  { id: 2, subject: 'Machine Learning', date: '2026-12-23', color: 'cyan' },
  { id: 3, subject: 'Data Structures', date: '2027-01-04', color: 'amber' },
];
const defaultNotes = [{ id: 1, title: 'Database normalization', body: '1NF: remove repeating groups.\n2NF: remove partial dependency.\n3NF: remove transitive dependency.', tag: 'Database Systems' }];
const initialSubjects = [
  { id: 'subject-databases', name: 'Database Systems', color: 'purple' },
  { id: 'subject-ml', name: 'Machine Learning', color: 'cyan' },
  { id: 'subject-ds', name: 'Data Structures', color: 'orange' },
];
const readStored = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : fallback;
  } catch {
    return fallback;
  }
};
const hashPassword = async (password, salt) => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${password}`));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
};

function App() {
  const [page, setPage] = useState('Overview');
  const [signedIn, setSignedIn] = useState(() => localStorage.getItem('sf-session') === 'signed-in' || sessionStorage.getItem('sf-session') === 'signed-in');
  const [staySignedIn, setStaySignedIn] = useState(() => localStorage.getItem('sf-stay-signed-in') === 'true');
  const [authMode, setAuthMode] = useState('signin');
  const [loginName, setLoginName] = useState(localStorage.getItem('sf-profile-name') || 'Hammad Khan');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginConfirmPassword, setLoginConfirmPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginNotice, setLoginNotice] = useState('');
  const [theme, setTheme] = useState(() => localStorage.getItem('sf-theme') === 'dark' ? 'dark' : 'light');
  useEffect(() => { document.documentElement.lang = 'en'; localStorage.setItem('sf-language', 'en'); }, []);
  const [profileName, setProfileName] = useState(() => localStorage.getItem('sf-profile-name') || 'Hammad Khan');
  const [profileDraft, setProfileDraft] = useState(() => localStorage.getItem('sf-profile-name') || 'Hammad Khan');
  const [profilePhoto, setProfilePhoto] = useState(() => localStorage.getItem('sf-profile-photo') || '');
  const [profilePhotoOpen, setProfilePhotoOpen] = useState(false);
  const [backendReady, setBackendReady] = useState(false);
  const [backendConnected, setBackendConnected] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tasks, setTasks] = useState(() => readStored('sf-tasks', initialTasks));
  const [notes, setNotes] = useState(() => readStored('sf-notes', defaultNotes));
  const [schedule, setSchedule] = useState(() => readStored('sf-schedule', initialSchedule).map((item,index)=>({...item,id:item.id??`seed-${index}`})));
  const [exams, setExams] = useState(() => readStored('sf-exams', initialExams));
  const [chat, setChat] = useState(() => readStored('sf-chat', [{role:'ai', text:'Hi!  I your StudyFlow coach. Ask me to explain a topic, make a revision plan, or quiz you.'}]));
  const [subjects, setSubjects] = useState(() => readStored('sf-subjects', initialSubjects));
  const [isSending, setIsSending] = useState(false);
  const [apiConfigured, setApiConfigured] = useState(null);
  const [chatError, setChatError] = useState('');
  const chatBodyRef = useRef(null);
  const searchInputRef = useRef(null);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [taskFilter, setTaskFilter] = useState('All');
  const [showTask, setShowTask] = useState(false);
  const [showSession, setShowSession] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [showExam, setShowExam] = useState(false);
  const [newSession, setNewSession] = useState({ day: 'Mon', time: '17:00', title: '', detail: '', length: '45 min', color: 'purple' });
  const [newExam, setNewExam] = useState({ subject: '', date: '' });
  const [newTask, setNewTask] = useState({title:'',subject:'',due:'Tomorrow',priority:'Medium'});
  const [newNote, setNewNote] = useState({title:'',body:'',tag:'General'});
  const [newSubject, setNewSubject] = useState('');
  const [showSubjectForm, setShowSubjectForm] = useState(false);
  const [writingDraft, setWritingDraft] = useState('');
  const [writingResult, setWritingResult] = useState('');
  const [toast, setToast] = useState('');
  const [databaseTable, setDatabaseTable] = useState('tasks');
  const [databaseQuery, setDatabaseQuery] = useState('');
  const [quickTask, setQuickTask] = useState('');
  const [taskSort, setTaskSort] = useState('Priority');
  const [activeFocusTaskId, setActiveFocusTaskId] = useState(null);

  useEffect(() => localStorage.setItem('sf-tasks', JSON.stringify(tasks)), [tasks]);
  useEffect(() => localStorage.setItem('sf-notes', JSON.stringify(notes)), [notes]);
  useEffect(() => localStorage.setItem('sf-schedule', JSON.stringify(schedule)), [schedule]);
  useEffect(() => localStorage.setItem('sf-exams', JSON.stringify(exams)), [exams]);
  useEffect(() => localStorage.setItem('sf-chat', JSON.stringify(chat)), [chat]);
  useEffect(() => localStorage.setItem('sf-subjects', JSON.stringify(subjects)), [subjects]);
  useEffect(() => {
    let cancelled = false;
    const connect = async () => {
      try {
        const response = await fetch('/api/data');
        if (!response.ok) throw new Error('Planner backend is unavailable.');
        const saved = await response.json();
        if (saved.initialized) {
          setSubjects(Array.isArray(saved.subjects) && saved.subjects.length ? saved.subjects : initialSubjects);
          setTasks(Array.isArray(saved.tasks) ? saved.tasks : []);
          setNotes(Array.isArray(saved.notes) ? saved.notes : []);
          setSchedule(Array.isArray(saved.schedule) ? saved.schedule : []);
          setExams(Array.isArray(saved.exams) ? saved.exams : []);
          setChat(Array.isArray(saved.chat) && saved.chat.length ? saved.chat : [{role:'ai',text:'Hi!  I your ChatGPT study assistant. Ask me to explain a topic, make a revision plan, or quiz you.'}]);
        } else {
          const seeded = await fetch('/api/data', {method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({tasks,notes,schedule,exams,chat,subjects})});
          if (!seeded.ok) throw new Error('Could not initialize planner data.');
        }
        if (!cancelled) setBackendConnected(true);
      } catch {
        if (!cancelled) setBackendConnected(false);
      } finally {
        if (!cancelled) setBackendReady(true);
      }
    };
    connect();
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (!backendReady || !backendConnected) return;
    const timeout = setTimeout(async () => {
      try {
        const response = await fetch('/api/data', {method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({tasks,notes,schedule,exams,chat,subjects})});
        if (!response.ok) throw new Error('Planner data could not be saved.');
      } catch {
        setBackendConnected(false);
      }
    }, 350);
    return () => clearTimeout(timeout);
  }, [tasks,notes,schedule,exams,chat,subjects,backendReady,backendConnected]);
  useEffect(() => { document.documentElement.dataset.theme=theme; localStorage.setItem('sf-theme',theme); }, [theme]);
  useEffect(() => localStorage.setItem('sf-profile-name',profileName), [profileName]);
  useEffect(() => { api.getChatStatus().then(data=>setApiConfigured(Boolean(data.configured))).catch(()=>setApiConfigured(false)); }, []);
  useEffect(() => { chatBodyRef.current?.scrollTo({top:chatBodyRef.current.scrollHeight,behavior:'smooth'}); }, [chat,isSending]);
  useEffect(() => {
    if (!profilePhotoOpen) return;
    const closePreview = event => { if (event.key === 'Escape') setProfilePhotoOpen(false); };
    window.addEventListener('keydown', closePreview);
    return () => window.removeEventListener('keydown', closePreview);
  }, [profilePhotoOpen]);
  useEffect(() => {
    const handleShortcut = event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
      if (event.key === 'Escape' && document.activeElement === searchInputRef.current) {
        setQuery('');
        searchInputRef.current.blur();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);
  useEffect(() => { if(!toast) return; const id=setTimeout(()=>setToast(''),2600); return ()=>clearTimeout(id); }, [toast]);

  const completed = tasks.filter(t=>t.done).length;
  const progress = tasks.length ? Math.round(completed/tasks.length*100) : 0;
  const filteredTasks = useMemo(()=>tasks.filter(t=>(t.title+' '+t.subject).toLowerCase().includes(query.toLowerCase())),[tasks,query]);
  const visibleTasks = useMemo(()=>{
    const filtered = filteredTasks.filter(task=>taskFilter==='All'||(taskFilter==='Completed'?task.done:!task.done));
    const priorityRank = {High:0,Medium:1,Low:2};
    return [...filtered].sort((a,b)=>{
      if(taskSort==='Priority') return (priorityRank[a.priority]??1)-(priorityRank[b.priority]??1)||Number(a.done)-Number(b.done);
      if(taskSort==='Status') return Number(a.done)-Number(b.done);
      return String(a.title).localeCompare(String(b.title));
    });
  },[filteredTasks,taskFilter,taskSort]);
  const filteredSchedule = useMemo(()=>schedule.filter(s=>(s.title+' '+s.detail).toLowerCase().includes(query.toLowerCase())),[schedule,query]);
  const filteredNotes = useMemo(()=>notes.filter(n=>(n.title+' '+n.body+' '+n.tag).toLowerCase().includes(query.toLowerCase())),[notes,query]);
  const filteredExams = useMemo(()=>exams.filter(x=>x.subject.toLowerCase().includes(query.toLowerCase())),[exams,query]);
  const weekDays = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const sessionsPerDay = weekDays.map(day=>schedule.filter(session=>(session.day||'Mon')===day).length);
  const todayDate = new Date();
  const todayIso = `${todayDate.getFullYear()}-${String(todayDate.getMonth()+1).padStart(2,'0')}-${String(todayDate.getDate()).padStart(2,'0')}`;
  const upcomingExam = [...exams].filter(exam=>exam.date>=todayIso).sort((a,b)=>a.date.localeCompare(b.date))[0];
  const daysToExam = upcomingExam ? Math.max(0,Math.ceil((new Date(`${upcomingExam.date}T00:00:00`)-new Date(todayDate.toDateString()))/86400000)) : null;
  const weeklyMax = Math.max(4,...sessionsPerDay);
  const go = name => {setPage(name);setMobileOpen(false);};
  const nextTask = tasks.find(task=>!task.done);
  const addTask = e => {e.preventDefault();if(!newTask.title.trim())return;setTasks(current=>[...current,{...newTask,id:Date.now(),done:false}]);setNewTask({title:'',subject:'',due:'Tomorrow',priority:'Medium'});setShowTask(false);setToast('Task added to your planner');};
  const addQuickTask = event => {
    event.preventDefault();
    const title = quickTask.trim();
    if (!title) return;
    setTasks(current=>[...current,{id:Date.now(),title,subject:'General',due:'Today',priority:'Medium',done:false}]);
    setQuickTask('');
    setToast('Task added');
  };
  const openSession = session => {setEditingSession(session?.id??null);setNewSession(session?{day:session.day||'Mon',time:session.time,title:session.title,detail:session.detail||'',length:session.length,color:session.color||'purple'}:{day:'Mon',time:'17:00',title:'',detail:'',length:'45 min',color:'purple'});setShowSession(true);};
  const addSession = e => {e.preventDefault();if(!newSession.title.trim())return;const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];setSchedule(current=>[...current.filter(item=>item.id!==editingSession),{...newSession,id:editingSession??Date.now()}].sort((a,b)=>days.indexOf(a.day||'Mon')-days.indexOf(b.day||'Mon')||a.time.localeCompare(b.time)));setNewSession({day:'Mon',time:'17:00',title:'',detail:'',length:'45 min',color:'purple'});setEditingSession(null);setShowSession(false);setToast(editingSession?'Study session updated':'Study session added');};
  const addExam = e => {e.preventDefault();if(!newExam.subject.trim()||!newExam.date)return;setExams(current=>[...current,{...newExam,id:Date.now(),color:'purple'}].sort((a,b)=>a.date.localeCompare(b.date)));setNewExam({subject:'',date:''});setShowExam(false);setToast('Exam added to your planner');};
  const submitPrompt = async (prompt, retry = false, onReply = null) => {
    const text=prompt.trim();
    if(!text||isSending)return;
    const previous=chat.filter(item=>['user','ai'].includes(item.role));
    const history=retry?previous:[...previous,{role:'user',text}];
    setChat(history);
    setMessage('');
    setChatError('');
    setIsSending(true);
    try {
      const data=await api.sendChat({messages:history.slice(-16).map(item=>({role:item.role==='ai'?'assistant':'user',content:item.text})),context:{tasks:tasks.slice(0,12).map(({title,subject,due,priority,done})=>({title,subject,due,priority,done})),sessions:schedule.slice(0,12).map(({day,time,title,detail,length})=>({day,time,title,detail,length})),exams:exams.slice(0,12).map(({subject,date})=>({subject,date}))}});
      setApiConfigured(true);
      setChat(current=>[...current,{role:'ai',text:data.reply}]);
      if (typeof onReply === 'function') onReply(data.reply);
    } catch(error) {
      setChatError(error.message||'Could not reach the coach. Check your connection and try again.');
    } finally {
      setIsSending(false);
    }
  };
  const sendMessage = e => {e.preventDefault();submitPrompt(message);};
  const runWritingAction = instruction => {
    const draft = writingDraft.trim();
    if (!draft || isSending) return;
    setWritingResult('');
    submitPrompt(`${instruction}\n\n${draft}`, false, setWritingResult);
  };
  const askCoach = text => {setMessage(text);go('AI Study Coach');};
  const addNote = e => {e.preventDefault();if(!newNote.title.trim())return;setNotes(current=>[{...newNote,id:Date.now()},...current]);setNewNote({title:'',body:'',tag:'General'});setToast('Note saved');};
  const addSubject = e => {
    e.preventDefault();
    const name = newSubject.trim();
    if (!name) return;
    if (subjects.some(subject=>subject.name.toLowerCase()===name.toLowerCase())) {
      setToast('That subject already exists');
      return;
    }
    const colors = ['purple','cyan','orange','green'];
    setSubjects(current=>[...current,{id:`subject-${Date.now()}`,name,color:colors[current.length%colors.length]}]);
    setNewSubject('');
    setShowSubjectForm(false);
    setToast('Subject added');
  };
  const initials = profileName.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase() || 'S';
  const saveProfile = event => {event.preventDefault();const name=profileDraft.trim();if(!name)return;setProfileName(name);setProfileDraft(name);setLoginName(name);setToast('Profile updated');};
  const saveProfilePhoto = event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if(!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)){
      setToast('Choose a JPG, PNG, or WebP image');
      return;
    }
    if(file.size>5*1024*1024){
      setToast('Choose an image smaller than 5 MB');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setToast('Could not read that image');
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => setToast('Could not open that image');
      image.onload = () => {
        const scale = Math.min(1,512/Math.max(image.width,image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1,Math.round(image.width*scale));
        canvas.height = Math.max(1,Math.round(image.height*scale));
        const context = canvas.getContext('2d');
        if(!context){
          setToast('Could not process that image');
          return;
        }
        context.drawImage(image,0,0,canvas.width,canvas.height);
        const photo = canvas.toDataURL('image/jpeg',0.82);
        try {
          localStorage.setItem('sf-profile-photo',photo);
          setProfilePhoto(photo);
          setToast('Profile photo updated');
        } catch {
          setToast('Could not save the photo on this device');
        }
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };
  const removeProfilePhoto = () => {
    localStorage.removeItem('sf-profile-photo');
    setProfilePhoto('');
    setToast('Profile photo removed');
  };
  const completeAuth = displayName => {
    const display = displayName.trim() || loginEmail.trim().split('@')[0];
    setProfileName(display);
    setProfileDraft(display);
    setLoginName(display);
    localStorage.setItem('sf-profile-name',display);
    if(staySignedIn){
      localStorage.setItem('sf-session','signed-in');
      sessionStorage.removeItem('sf-session');
      localStorage.setItem('sf-stay-signed-in','true');
    }else{
      sessionStorage.setItem('sf-session','signed-in');
      localStorage.removeItem('sf-session');
      localStorage.setItem('sf-stay-signed-in','false');
    }
    setSignedIn(true);
  };
  const signIn = async event => {
    event.preventDefault();
    setLoginError('');
    setLoginNotice('');
    if(!loginEmail.trim()||!loginPassword.trim()){
      setLoginError('Enter your email and password to continue.');
      return;
    }
    let account;
    try {
      account = JSON.parse(localStorage.getItem('sf-demo-account')||'null');
    } catch {
      setLoginError('Could not read the saved demo account. Please register again.');
      return;
    }
    if(typeof account?.name!=='string'||typeof account?.email!=='string'||typeof account?.salt!=='string'||typeof account?.passwordHash!=='string'){
      setLoginError('No valid demo account found. Create an account first.');
      return;
    }
    if(account.email.toLowerCase()!==loginEmail.trim().toLowerCase()){
      setLoginError('No account found for this email. Check it or create an account.');
      return;
    }
    try {
      const passwordHash = await hashPassword(loginPassword,account.salt);
      if(passwordHash!==account.passwordHash){
        setLoginError('Incorrect password. Please try again.');
        return;
      }
    } catch {
      setLoginError('Could not verify your password in this browser. Please try again.');
      return;
    }
    completeAuth(account.name);
  };
  const register = async event => {
    event.preventDefault();
    setLoginError('');
    setLoginNotice('');
    if(!loginName.trim()){
      setLoginError('Enter your name to create an account.');
      return;
    }
    if(!loginEmail.trim()){
      setLoginError('Enter your email address.');
      return;
    }
    if(loginPassword.length<6){
      setLoginError('Use a password with at least 6 characters.');
      return;
    }
    if(loginPassword!==loginConfirmPassword){
      setLoginError('Passwords do not match.');
      return;
    }
    try {
      const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
      const passwordHash = await hashPassword(loginPassword,salt);
      localStorage.setItem('sf-demo-account',JSON.stringify({name:loginName.trim(),email:loginEmail.trim(),salt,passwordHash}));
    } catch {
      setLoginError('Could not save your demo account in this browser. Please try again.');
      return;
    }
    setAuthMode('signin');
    setLoginPassword('');
    setLoginConfirmPassword('');
    setLoginNotice('Account created. Sign in with your email and password to continue.');
  };
  const requestPasswordReset = event => {
    event.preventDefault();
    setLoginNotice('');
    setLoginError('Password reset is not connected in this demo. A production reset needs an authentication provider and email delivery.');
  };
  const switchAuthMode = mode => {
    setAuthMode(mode);
    setLoginError('');
    setLoginNotice('');
    setLoginPassword('');
    setLoginConfirmPassword('');
  };
  const signOut = () => {localStorage.removeItem('sf-session');sessionStorage.removeItem('sf-session');setSignedIn(false);setAuthMode('signin');setLoginPassword('');setLoginConfirmPassword('');setLoginError('');setLoginNotice('');};

  const Sidebar = () => <aside className={`sidebar ${mobileOpen?'open':''}`}>
    <button type="button" className="brand brand-home" aria-label="StudyFlow AI home" onClick={()=>{go('Overview');setMobileOpen(false);}}><span className="brand-mark"><img src={studyflowLogo} alt="" /></span><span className="brand-copy"><b>StudyFlow<span> AI</span></b><small>YOUR LEARNING SPACE</small></span><span className="mobile-close icon-btn" aria-hidden="true"><X size={18}/></span></button>
    {nav.map(section=><div className="nav-section" key={section.group}><div className="nav-label">{section.group}</div>{section.items.map(([name,Icon])=><button key={name} className={`nav-link ${page===name?'active':''}`} onClick={()=>go(name)}><Icon size={18}/><span>{name}</span>{name==='AI Study Coach'&&<i className="new-dot"/>}</button>)}</div>)}
    <div className="sidebar-bottom"><div className="streak-card"><div className="streak-top"><span className="streak-icon"><CalendarDays size={17}/></span><b>This week</b><span className="streak-live">{schedule.length} PLANNED</span></div><p>{completed} of {tasks.length} tasks complete. Keep making steady progress.</p><div className="streak-days">{weekDays.map((day,i)=><span className={sessionsPerDay[i]?'lit':''} key={day}>{day[0]}</span>)}</div></div><button className="profile profile-button" onClick={()=>go('Settings')}><div className="avatar">{profilePhoto?<img src={profilePhoto} alt=""/>:initials}</div><div><b>{profileName}</b><small>Student account</small></div><MoreHorizontal size={19}/></button></div>
  </aside>;

  const Header = () => <header className="topbar"><button className="icon-btn menu-btn" aria-label="Open navigation" onClick={()=>setMobileOpen(true)}><Menu/></button><button type="button" className="header-brand" aria-label="StudyFlow AI home" onClick={()=>go('Overview')}><img src={studyflowLogo} alt=""/><span>StudyFlow <b>AI</b></span></button><div className="crumb">Workspace <span>/</span> <b>{page}</b></div><div className="top-actions"><label className="searchbox"><Search size={16}/><input ref={searchInputRef} aria-label="Search your workspace" placeholder="Search your workspace..." value={query} onChange={e=>setQuery(e.target.value)}/><kbd>Ctrl K</kbd></label><button className="icon-btn notification" aria-label="Notifications" onClick={()=>setToast('You all caught up!')}><Bell size={18}/><i/></button><span className="top-avatar-picker"><button type="button" className="top-avatar avatar-preview-trigger" aria-label="View profile picture" onClick={()=>setProfilePhotoOpen(true)}>{profilePhoto?<img src={profilePhoto} alt=""/>:initials}</button><label className="avatar-edit-indicator" title="Change profile photo"><Camera size={10}/><input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Change profile photo" onChange={saveProfilePhoto}/></label></span><button type="button" className="icon-btn top-profile-edit" aria-label="Edit profile" title="Edit profile" onClick={()=>go('Settings')}><Pencil size={15}/></button><button type="button" className="top-signout" onClick={signOut}><LogOut size={15}/><span>Log out</span></button></div></header>;

  const titleBlock = (eyebrow,title,sub,action=null)=><div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1 className="animated-title">{title}</h1><p>{sub}</p></div>{action}</div>;

  const Dashboard = () => <>
    <section className="hero"><div className="hero-copy"><div className="hero-pill"><span className="pulse"/>  YOUR PERSONAL LEARNING SPACE</div><h1>Make today<br/> <em>count.</em></h1><p>{nextTask?`Next priority: ${nextTask.title}`:'A little progress each day adds up to big results. Add a task to begin.'}</p><div className="hero-actions"><button className="btn-primary" onClick={()=>go('My timetable')}>View my plan <ArrowRight size={16}/></button><button className="btn-ghost" onClick={()=>go('Focus room')}><Timer size={16}/> Start 25-minute focus</button></div></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><img className="hero-illustration" src={studyIllustration} alt="An open study book, learning cards, pencil, and plant"/><div className="float-chip chip-top"><Sparkles size={14}/> Focus timer <b>READY</b></div><div className="float-chip chip-bottom"><CalendarDays size={15}/> {schedule.length} planned sessions</div><div className="hero-glow"/></div><div className="hero-index">01 <span></span> YOUR DAY, YOUR PACE</div></section>
    <div className="stats-grid"><Stat icon={CalendarDays} label="Planned sessions" value={schedule.length} change="Across your weekly plan" color="violet"/><Stat icon={CheckCircle2} label="Tasks completed" value={`${completed}/${tasks.length}`} change={`${progress}% completion rate`} color="mint"/><Stat icon={Target} label="Next exam" value={daysToExam===null?'':`${daysToExam} days`} change={upcomingExam?.subject||'Add an exam to your planner'} color="amber"/><Stat icon={FileText} label="Notes saved" value={notes.length} change="In your notes library" color="blue"/></div>
    <div className="dashboard-grid"><section className="panel schedule-panel"><div className="panel-head"><div><div className="eyebrow">YOUR PLAN</div><h3>Weekly schedule</h3></div><button className="text-btn" onClick={()=>go('My timetable')}>Full timetable <ArrowRight size={14}/></button></div><div className="date-strip"><span className="date-dot"/> YOUR STUDY SESSIONS <span className="date-muted"></span> {filteredSchedule.length} SESSIONS</div><div className="timeline">{filteredSchedule.slice(0,5).map((s,i)=><div className="timeline-row" key={s.id||s.time}><div className="time-label">{s.day||'Mon'} {s.time}</div><div className={`timeline-marker ${s.color}`}/><div className="timeline-content"><b>{s.title}</b><small>{s.detail}</small></div><span className="duration">{s.length}</span></div>)}</div><button className="schedule-add" onClick={()=>openSession()}><Plus size={15}/> Add a study session</button></section>
      <section className="panel coach-panel"><div className="panel-head"><div><div className="eyebrow">YOUR PERSONAL STUDY PARTNER</div><h3><span className="sparkle-text"><Sparkles size={18}/></span> Your study coach</h3></div><span className={`online ${apiConfigured===false?'offline':''}`}><i/> {apiConfigured===null?'CHECKING':apiConfigured?'READY':'SETUP NEEDED'}</span></div><div className="coach-message"><div className="bot-avatar"><BrainCircuit size={22}/></div><div><b>Make your next study session count.</b><p>Your coach can use your saved tasks, sessions, and exams to create a plan that fits your workload.</p></div></div><div className="suggestions"><button onClick={()=>askCoach('Make me a revision plan for my upcoming exams.')}>Plan my revision <ArrowUpRight size={13}/></button><button onClick={()=>askCoach('Help me understand database normalization with a simple example.')}>Explain a topic <ArrowUpRight size={13}/></button></div><button className="coach-cta" onClick={()=>go('AI Study Coach')}>Open AI study coach <ArrowRight size={15}/></button></section></div>
    <div className="lower-grid"><section className="panel tasks-panel"><div className="panel-head"><div><div className="eyebrow">STAY ON TRACK</div><h3>Tasks & assignments</h3></div><button className="icon-btn" onClick={()=>setShowTask(true)}><Plus size={18}/></button></div><div className="task-progress"><div><span>{completed} of {tasks.length} completed</span><b>{progress}%</b></div><div className="progress-track"><i style={{width:`${progress}%`}}/></div></div><form className="quick-task" onSubmit={addQuickTask}><input aria-label="Quick add task" placeholder="Quick add a task..." value={quickTask} onChange={event=>setQuickTask(event.target.value)}/><button type="submit" disabled={!quickTask.trim()} aria-label="Add task"><Plus size={16}/></button></form>{filteredTasks.slice(0,3).map(t=><TaskRow key={t.id} task={t} onToggle={()=>setTasks(current=>current.map(x=>x.id===t.id?{...x,done:!x.done}:x))}/>)}<button className="bottom-link" onClick={()=>go('Tasks & assignments')}>View all tasks <ArrowRight size={14}/></button></section>
      <section className="panel progress-panel"><div className="panel-head"><div><div className="eyebrow">CONSISTENCY WINS</div><h3>Sessions by weekday</h3></div><span className="select-small">This week</span></div><div className="chart-area"><div className="chart-y"><span>{weeklyMax}</span><span>{Math.ceil(weeklyMax*.75)}</span><span>{Math.ceil(weeklyMax*.5)}</span><span>{Math.ceil(weeklyMax*.25)}</span><span>0</span></div><div className="chart-bars">{weekDays.map((day,i)=><div className="bar-col" key={day}><div className="bar" style={{height:`${Math.max(4,sessionsPerDay[i]/weeklyMax*100)}%`}} title={`${sessionsPerDay[i]} sessions`}/><small>{day[0]}</small></div>)}</div></div><div className="chart-foot"><span><i/> PLANNED SESSIONS</span><b>{schedule.length} <small>this week</small></b></div></section></div>
  </>;

  const TasksPage = () => <>{titleBlock('GET THINGS DONE','Tasks & assignments','Small steps. Clear priorities. Real progress.',<button className="btn-primary" onClick={()=>setShowTask(true)}><Plus size={16}/> New task</button>)}<section className="panel full-panel"><div className="task-summary"><div><span>All tasks</span><b>{tasks.length}</b></div><div><span>Completed</span><b className="green-text">{completed}</b></div><div><span>Remaining</span><b>{tasks.length-completed}</b></div></div><div className="task-toolbar"><div className="task-filters" role="group" aria-label="Filter tasks">{['All','Active','Completed'].map(filter=><button type="button" key={filter} className={taskFilter===filter?'selected':''} aria-pressed={taskFilter===filter} onClick={()=>setTaskFilter(filter)}>{filter}<span>{filter==='All'?tasks.length:filter==='Completed'?completed:tasks.length-completed}</span></button>)}</div><label className="task-sort">Sort <select aria-label="Sort tasks" value={taskSort} onChange={event=>setTaskSort(event.target.value)}><option>Priority</option><option>Status</option><option>Name</option></select></label></div><div className="task-list">{visibleTasks.map(t=><TaskRow key={t.id} task={t} onToggle={()=>setTasks(current=>current.map(x=>x.id===t.id?{...x,done:!x.done}:x))} onDelete={()=>setTasks(current=>current.filter(x=>x.id!==t.id))} onFocus={!t.done?()=>{setActiveFocusTaskId(t.id);go('Focus room');}:undefined}/>)}</div>{visibleTasks.length===0&&<div className="empty">{filteredTasks.length===0?'No tasks match your search.':'No '+taskFilter.toLowerCase()+' tasks right now.'}</div>}</section></>;

  const Timetable = () => <>{titleBlock('PLAN WITH PURPOSE','My timetable','A balanced plan gives every subject its time.',<button className="btn-primary" onClick={()=>openSession()}><Plus size={16}/> Add session</button>)}<section className="panel full-panel"><div className="week-head"><div><b>Your weekly plan</b><small>{schedule.length} STUDY SESSIONS</small></div></div><div className="week-grid">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d,i)=><div className={`week-day ${i===0?'today':''}`} key={d}><span>{d.toUpperCase()}</span><b>{schedule.filter(s=>(s.day||'Mon')===d).length}</b><i style={{height:Math.min(92,18+schedule.filter(s=>(s.day||'Mon')===d).length*24)+'px'}}/></div>)}</div><div className="divider"/><div className="panel-head"><h3>Planned sessions</h3><span className="muted">Add, edit or remove sessions</span></div>{filteredSchedule.length===0&&<div className="empty">No matching sessions. Add one to build your timetable.</div>}{filteredSchedule.map(s=><div className="session-row" key={s.id||s.time}><span className="session-time">{s.day||'Mon'}  {s.time}</span><i className={`session-line ${s.color}`}/><div><b>{s.title}</b><small>{s.detail||'Study session'}</small></div><span className="duration">{s.length}</span><button className="icon-btn delete-task" aria-label={`Edit ${s.title}`} onClick={()=>openSession(s)}><Pencil size={14}/></button><button className="icon-btn delete-task" aria-label={`Delete ${s.title}`} onClick={()=>setSchedule(current=>current.filter(item=>item.id!==s.id))}><X size={15}/></button></div>)}</section></>;

  const CoachPage = <>{titleBlock('GPT-POWERED STUDY PARTNER','ChatGPT Study Coach','Ask GPT to explain lessons, make revision plans, write, rewrite, and improve your study content.',<button className="btn-ghost" onClick={()=>{setChat([{role:'ai',text:'Hi!  I your StudyFlow AI assistant. Ask me to explain a topic, write something, or help you revise.'}]);setChatError('');}}>New chat <Plus size={15}/></button>)}{apiConfigured===false&&<div className="ai-setup"><div className="ai-setup-icon"><Settings size={18}/></div><div><b>Connect your AI coach</b><p>Add your OpenAI key to <code>.env.local</code> as <code>OPENAI_API_KEY=your_key</code>, then restart the dev server. Keep the key private and out of frontend code.</p></div></div>}<section className="panel writer-panel"><div className="writer-heading"><div className="bot-avatar"><Pencil size={19}/></div><div><b>AI Writing Assistant</b><small>Draft, rewrite, summarize, or polish your text with ChatGPT.</small></div></div><textarea value={writingDraft} onChange={event=>setWritingDraft(event.target.value)} rows={4} placeholder="Paste your text or describe what you want to write" aria-label="Text for AI writing assistant"/><div className="writer-actions"><button type="button" disabled={isSending||!writingDraft.trim()} onClick={()=>runWritingAction('Write a complete, clear and well-structured draft based on this request. Use a natural tone, include an appropriate greeting and closing if it is a letter, and do not invent personal details.')}> Write</button><button type="button" disabled={isSending||!writingDraft.trim()} onClick={()=>runWritingAction('Rewrite this text to make it clearer and more natural while preserving its meaning.')}>  Rewrite</button><button type="button" disabled={isSending||!writingDraft.trim()} onClick={()=>runWritingAction('Summarize this text into clear key points without losing important information.')}> Summarize</button><button type="button" disabled={isSending||!writingDraft.trim()} onClick={()=>runWritingAction('Correct grammar, spelling, and punctuation. Return the corrected version.')}> Fix grammar</button><button type="button" className="writer-clear" onClick={()=>{setWritingDraft('');setWritingResult('');}}>Clear</button></div>{writingResult&&<div className="writer-result" aria-live="polite"><div className="writer-result-title">Generated draft</div><pre>{writingResult}</pre></div>}</section><section className="panel chat-panel"><div className="chat-top"><div className="bot-avatar"><BrainCircuit size={22}/></div><div><b>ChatGPT study assistant</b><small><i/> {apiConfigured===false?'Waiting for API setup':isSending?'Thinking through your question':apiConfigured?'Ready for your next question':'Checking connection'}</small></div><span className="powered">ChatGPT</span></div><div className="chat-body" ref={chatBodyRef} aria-live="polite">{chat.map((m,i)=><div className={`chat-line ${m.role}`} key={`${i}-${m.role}`}><div className="mini-bot"><Sparkles size={14}/></div><div className="bubble">{m.text}</div></div>)}{isSending&&<div className="chat-line ai"><div className="mini-bot"><Sparkles size={14}/></div><div className="bubble typing-indicator"><i/><i/><i/><span>Thinking</span></div></div>}</div>{chatError&&<div className="chat-error" role="alert"><span>{chatError}</span><button type="button" onClick={()=>submitPrompt(chat.filter(item=>item.role==='user').at(-1)?.text||'',true)}>Try again</button></div>}<div className="prompt-chips"><button type="button" disabled={isSending} onClick={()=>submitPrompt('Explain database normalization in simple words, with an example.')}> Explain a topic</button><button type="button" disabled={isSending} onClick={()=>submitPrompt('Make me a 7-day revision plan based on my upcoming exams and tasks.')}> Make a study plan</button><button type="button" disabled={isSending} onClick={()=>submitPrompt('Give me 5 practice questions about binary trees, then wait for my answers.')}> Practice questions</button></div><form className="chat-input" onSubmit={sendMessage}><input aria-label="Message your study coach" value={message} onChange={e=>setMessage(e.target.value)} placeholder="Ask a question or tell me what you studying" disabled={isSending}/><button className="send-btn" aria-label="Send message" disabled={isSending||!message.trim()}><Send size={17}/></button></form><small className="chat-disclaimer">AI responses can be wrong. Chat messages and your saved tasks, sessions, and exam dates are sent to OpenAI to generate replies.</small></section></>;

  const NotesPage = () => <>{titleBlock('YOUR KNOWLEDGE HUB','My notes','Keep important ideas organised and easy to find.')}<div className="notes-layout"><form className="panel note-editor" onSubmit={addNote}><div className="eyebrow">QUICK NOTE</div><h3>Capture an idea</h3><input required placeholder="Note title" value={newNote.title} onChange={e=>setNewNote({...newNote,title:e.target.value})}/><input list="subject-options" placeholder="Subject or tag" value={newNote.tag} onChange={e=>setNewNote({...newNote,tag:e.target.value})}/><textarea placeholder="Write your key points here..." rows="6" value={newNote.body} onChange={e=>setNewNote({...newNote,body:e.target.value})}/><button className="btn-primary">Save note <ArrowRight size={15}/></button></form><div className="notes-list">{filteredNotes.map(n=><article className="panel note-card" key={n.id}><div className="note-card-top"><span className="note-icon"><FileText size={17}/></span><span className="note-tag">{n.tag}</span><button className="icon-btn" aria-label={`Delete ${n.title}`} onClick={()=>setNotes(current=>current.filter(x=>x.id!==n.id))}><X size={15}/></button></div><h3>{n.title}</h3><p>{n.body}</p></article>)}{filteredNotes.length===0&&<div className="empty">No matching notes.</div>}</div></div></>;

  const SubjectsPage = () => <>{titleBlock('YOUR CLASS LIBRARY','My subjects','Keep your courses together and find their tasks, notes, and exams.',<button className="btn-primary" onClick={()=>setShowSubjectForm(value=>!value)}><Plus size={16}/> Add subject</button>)}{showSubjectForm&&<form className="panel subject-form" onSubmit={addSubject}><label htmlFor="new-subject-name">Subject name</label><div><input id="new-subject-name" autoFocus maxLength={60} placeholder="e.g. Biology" value={newSubject} onChange={event=>setNewSubject(event.target.value)}/><button className="btn-primary" type="submit">Save subject <ArrowRight size={15}/></button></div></form>}<section className="subject-grid">{subjects.map(subject=>{const taskCount=tasks.filter(task=>task.subject?.toLowerCase()===subject.name.toLowerCase()).length;const noteCount=notes.filter(note=>note.tag?.toLowerCase()===subject.name.toLowerCase()).length;const examCount=exams.filter(exam=>exam.subject?.toLowerCase()===subject.name.toLowerCase()).length;return <article className="panel subject-card" key={subject.id}><div className={`subject-card-icon ${subject.color||'purple'}`}><BookOpen size={21}/></div><button type="button" className="icon-btn subject-delete" aria-label={`Remove ${subject.name}`} title="Remove subject" disabled={subjects.length<2} onClick={()=>setSubjects(current=>current.filter(item=>item.id!==subject.id))}><X size={15}/></button><h2>{subject.name}</h2><p>Course overview</p><div className="subject-counts"><span><b>{taskCount}</b> tasks</span><span><b>{noteCount}</b> notes</span><span><b>{examCount}</b> exams</span></div><button type="button" className="subject-link" onClick={()=>{setQuery(subject.name);go('Tasks & assignments');}}>View subject tasks <ArrowRight size={14}/></button></article>})}{subjects.length===0&&<div className="panel empty">No subjects yet. Choose  subject to create your first one.</div>}</section></>;

  const FocusPage = <FocusTimer tasks={tasks.filter(task=>!task.done)} initialTaskId={activeFocusTaskId} />;

  const ExamsPage = () => { const upcoming=upcomingExam; return <>{titleBlock('BE READY, NOT RUSHED','Exam planner','Know what coming. Prepare with confidence.',<button className="btn-primary" onClick={()=>setShowExam(true)}><Plus size={16}/> Add exam</button>)}<div className="exam-grid"><div className="panel exam-feature"><div className="eyebrow">UP NEXT</div><div className="exam-icon"><GraduationCap size={27}/></div>{upcoming?<><h2>{upcoming.subject}</h2><p>{new Date(`${upcoming.date}T00:00:00`).toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'})}</p><div className="countdown"><b>{daysToExam}</b><span>DAYS TO GO</span></div></>:<><h2>No upcoming exams</h2><p>Add an exam to start preparing.</p></>}</div><div className="panel exam-side"><div className="eyebrow">YOUR EXAM LIST</div>{filteredExams.map(x=><div className="exam-row" key={x.id}><span className={`exam-dot ${x.color}`}/><div><b>{x.subject}</b><small>{new Date(`${x.date}T00:00:00`).toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'})}</small></div><span className="exam-days">{Math.max(0,Math.ceil((new Date(`${x.date}T00:00:00`)-new Date(new Date().toDateString()))/86400000))} days</span><button className="icon-btn delete-task" aria-label={`Delete ${x.subject}`} onClick={()=>setExams(current=>current.filter(item=>item.id!==x.id))}><X size={15}/></button></div>)}{filteredExams.length===0&&<div className="empty">No matching exams.</div>}</div></div></> };

  const ProgressPage = () => <>{titleBlock('YOUR GROWTH','Progress & achievements','A clear view of the work you planned and completed.')}<div className="stats-grid"><Stat icon={CalendarDays} label="Planned sessions" value={schedule.length} change="Across your weekly plan" color="violet"/><Stat icon={CheckCircle2} label="Tasks completed" value={`${completed}/${tasks.length}`} change={`${progress}% completion rate`} color="mint"/><Stat icon={Target} label="Next exam" value={daysToExam===null?'':`${daysToExam} days`} change={upcomingExam?.subject||'No upcoming exams'} color="amber"/><Stat icon={FileText} label="Notes saved" value={notes.length} change="In your notes library" color="blue"/></div><section className="panel full-panel progress-detail"><div className="panel-head"><div><div className="eyebrow">YOUR WEEK AT A GLANCE</div><h3>Planned sessions by weekday</h3></div><span className="muted">Number of sessions</span></div><div className="chart-area large-chart"><div className="chart-y"><span>{weeklyMax}</span><span>{Math.ceil(weeklyMax*.75)}</span><span>{Math.ceil(weeklyMax*.5)}</span><span>{Math.ceil(weeklyMax*.25)}</span><span>0</span></div><div className="chart-bars">{weekDays.map((day,i)=><div className="bar-col" key={day}><div className="bar" style={{height:`${Math.max(4,sessionsPerDay[i]/weeklyMax*100)}%`}} title={`${sessionsPerDay[i]} sessions`}/><small>{day}</small></div>)}</div></div></section></>;

  const SettingsPage = () => <>{titleBlock('MAKE IT YOURS','Settings','Manage your profile, appearance, and StudyFlow connections.')}<section className="panel full-panel settings-panel"><form className="settings-profile" onSubmit={saveProfile}><div className="avatar">{profilePhoto?<img src={profilePhoto} alt={`${profileName} profile`}/>:initials}</div><div className="profile-edit"><label htmlFor="profile-name">Display name</label><input id="profile-name" maxLength={50} value={profileDraft} onChange={event=>setProfileDraft(event.target.value)} placeholder="Your name"/><small>Stored on this device</small><label className="photo-upload" htmlFor="profile-photo">Choose profile photo<input id="profile-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={saveProfilePhoto}/></label>{profilePhoto&&<button type="button" className="remove-photo" onClick={removeProfilePhoto}>Remove photo</button>}</div><button type="submit" className="btn-primary">Save profile</button></form><div className="appearance-setting"><div><b>Appearance</b><p>Choose light or dark mode. Your preference is saved on this device.</p></div><div className="theme-options" role="group" aria-label="Choose appearance"><button type="button" className={theme==='light'?'selected':''} aria-pressed={theme==='light'} onClick={()=>setTheme('light')}><span></span> Light</button><button type="button" className={theme==='dark'?'selected':''} aria-pressed={theme==='dark'} onClick={()=>setTheme('dark')}><span></span> Dark</button></div></div><button type="button" className="backend-setting settings-link-button" onClick={()=>go('AI Study Coach')}><div className={`backend-indicator ${apiConfigured?'connected':apiConfigured===false?'offline':''}`}/><div><b>AI study coach</b><p>{apiConfigured===null?'Checking connection':apiConfigured?'ChatGPT connection ready':'API key required to enable GPT replies'}</p></div><ArrowRight size={16}/></button><div className="backend-setting"><div className={`backend-indicator ${backendConnected?'connected':backendConnected===false?'offline':''}`}/><div><b>Planner data</b><p>{backendConnected===null?'Connecting to local backend':backendConnected?'Saved to the StudyFlow backend on this computer.':'Backend unavailable. Your browser copy is still available.'}</p></div></div><div className="backend-setting account-setting"><div className="backend-indicator connected"/><div><b>Account session</b><p>{staySignedIn?'Stay signed in is enabled on this device.':'Session ends when this browser session closes.'}</p></div><button type="button" className="btn-ghost" onClick={signOut}>Sign out</button></div></section></>;

  const databaseCollections = [
    { name: 'subjects', label: 'Subjects', data: subjects },
    { name: 'tasks', label: 'Tasks', data: tasks },
    { name: 'notes', label: 'Notes', data: notes },
    { name: 'schedule', label: 'Schedule', data: schedule },
    { name: 'exams', label: 'Exams', data: exams },
    { name: 'chat', label: 'Chat history', data: chat },
  ];
  const selectedCollection = databaseCollections.find(collection=>collection.name===databaseTable) || databaseCollections[0];
  const databaseRows = selectedCollection.data
    .map((record,index)=>({record,index}))
    .filter(({record})=>JSON.stringify(record).toLowerCase().includes(databaseQuery.trim().toLowerCase()));
  const DatabasePage = () => <>{titleBlock('YOUR LOCAL DATA','Database','Explore the records StudyFlow saves on this computer.')}<section className="database-overview"><div className="database-status panel"><div className={`database-status-icon ${backendConnected?'is-connected':backendConnected===false?'is-offline':''}`}><Database size={20}/></div><div><span>DATABASE STATUS</span><b>{backendConnected===null?'Connecting':backendConnected?'Connected':'Offline'}</b><small>{backendConnected?'JSON file  data/studyflow.json':'Browser copy is active'}</small></div><i className={backendConnected?'is-connected':backendConnected===false?'is-offline':''}/></div>{databaseCollections.map((collection,index)=><button type="button" className={`database-count panel ${databaseTable===collection.name?'selected':''}`} onClick={()=>setDatabaseTable(collection.name)} key={collection.name} style={{'--card-index':index}}><span>{collection.label}</span><b>{collection.data.length}</b><small>records</small></button>)}</section><section className="panel database-browser"><div className="database-browser-head"><div><div className="eyebrow">SAVED COLLECTIONS</div><h3>Browse your data</h3></div><label className="database-search"><Search size={15}/><input aria-label="Filter database records" placeholder={`Filter ${selectedCollection.label.toLowerCase()}...`} value={databaseQuery} onChange={event=>setDatabaseQuery(event.target.value)}/></label></div><div className="database-tabs" role="tablist" aria-label="Database collections">{databaseCollections.map(collection=><button type="button" role="tab" aria-selected={databaseTable===collection.name} className={databaseTable===collection.name?'selected':''} onClick={()=>setDatabaseTable(collection.name)} key={collection.name}>{collection.label}<span>{collection.data.length}</span></button>)}</div><div className="database-table-wrap"><table className="database-table"><thead><tr><th>#</th><th>Record</th><th>Fields</th><th>Preview</th></tr></thead><tbody>{databaseRows.map(({record,index})=><tr key={record.id??index}><td>{index+1}</td><td><code>{record.id??`${selectedCollection.name}-${index+1}`}</code></td><td>{Object.keys(record).length}</td><td><pre>{JSON.stringify(record,null,2)}</pre></td></tr>)}</tbody></table>{databaseRows.length===0&&<div className="empty">{selectedCollection.data.length?'No records match this filter.':'No records saved in this collection yet.'}</div>}</div><div className="database-foot"><span>Showing {databaseRows.length} of {selectedCollection.data.length} records</span><span>Changes save automatically</span></div></section></>;

  const pages = {'Overview':Dashboard(),'Tasks & assignments':TasksPage(),'My timetable':Timetable(),'AI Study Coach':CoachPage,'My subjects':SubjectsPage(),'My notes':NotesPage(),'Focus room':FocusPage,'Exam planner':ExamsPage(),'Progress':ProgressPage(),'Settings':SettingsPage()};
  if (!signedIn) return <main className="login-screen"><div className="login-glow login-glow-one"/><div className="login-glow login-glow-two"/><section className="login-card"><div className="login-brand"><img src={studyflowLogo} alt="StudyFlow logo"/><div><b>StudyFlow <span>AI</span></b><small>YOUR LEARNING SPACE</small></div></div>{authMode!=='forgot'&&<div className="auth-tabs" role="tablist" aria-label="Account access"><button type="button" role="tab" aria-selected={authMode==='signin'} className={authMode==='signin'?'active':''} onClick={()=>switchAuthMode('signin')}>Sign in</button><button type="button" role="tab" aria-selected={authMode==='register'} className={authMode==='register'?'active':''} onClick={()=>switchAuthMode('register')}>Create account</button></div>}<div className="login-heading"><span className="eyebrow">{authMode==='signin'?'WELCOME BACK':authMode==='register'?'JOIN STUDYFLOW':'PASSWORD HELP'}</span><h1>{authMode==='signin'?'Make every study session count.':authMode==='register'?'Start building better study habits.':'Reset your password'}</h1><p>{authMode==='signin'?'Sign in to continue to your personal learning workspace.':authMode==='register'?'Create a local profile and organize your learning in one place.':'Enter your account email to request a reset link. Email reset is not connected in this demo.'}</p></div><form onSubmit={authMode==='signin'?signIn:authMode==='register'?register:requestPasswordReset} className="login-form">{authMode!=='forgot'&&<label>Your name<input value={loginName} onChange={e=>setLoginName(e.target.value)} placeholder="Your name" autoComplete="name" required={authMode==='register'}/></label>}<label>Email address<input type="email" value={loginEmail} onChange={e=>setLoginEmail(e.target.value)} placeholder="you@example.com" autoComplete="username" required/></label>{authMode!=='forgot'&&<label>Password<input type="password" value={loginPassword} onChange={e=>setLoginPassword(e.target.value)} placeholder={authMode==='register'?'Create a password':'Enter your password'} autoComplete={authMode==='register'?'new-password':'current-password'} required/></label>}{authMode!=='forgot'&&<button type="button" className="forgot-link" onClick={()=>switchAuthMode('forgot')}>Forgot password?</button>}{authMode==='register'&&<label>Confirm password<input type="password" value={loginConfirmPassword} onChange={e=>setLoginConfirmPassword(e.target.value)} placeholder="Repeat your password" autoComplete="new-password" required/></label>}{authMode==='signin'&&<label className="stay-signed"><input type="checkbox" checked={staySignedIn} onChange={e=>setStaySignedIn(e.target.checked)}/> <span>Stay signed in</span></label>}{loginError&&<p className="login-error" role="alert">{loginError}</p>}{loginNotice&&<p className="login-notice" role="status">{loginNotice}</p>}<button className="btn-primary login-submit" type="submit">{authMode==='signin'?'Sign in':authMode==='register'?'Create account':'Request reset link'} <ArrowRight size={16}/></button>{authMode==='forgot'&&<button type="button" className="forgot-back" onClick={()=>switchAuthMode('signin')}>Back to sign in</button>}</form><p className="login-note">Demo account for this local project. This does not create a secure real account or send credentials to a server.</p></section></main>;

  return <div className="app-shell"><div className="ambient-emojis" aria-hidden="true"><span></span><span></span><span></span><span> </span><span></span></div><datalist id="subject-options">{subjects.map(subject=><option key={subject.id} value={subject.name}/>)}</datalist>{profilePhotoOpen&&<div className="profile-photo-backdrop" role="presentation" onClick={()=>setProfilePhotoOpen(false)}><section className="profile-photo-dialog" role="dialog" aria-modal="true" aria-label="Profile picture" onClick={event=>event.stopPropagation()}><button type="button" className="profile-photo-back" onClick={()=>setProfilePhotoOpen(false)}><ArrowRight size={16}/> Back</button>{profilePhoto?<img className="profile-photo-large" src={profilePhoto} alt={`${profileName} profile picture`}/>:<div className="profile-photo-initials">{initials}</div>}<b>{profileName}</b></section></div>}<Sidebar/><main className="main"><Header/><div className="content"><div key={page} className="page-view">{pages[page]||Dashboard()}</div><footer>© 2026 STUDYFLOW AI <span>DESIGNED FOR BETTER LEARNING</span></footer></div></main>{mobileOpen&&<div className="scrim" onClick={()=>setMobileOpen(false)}/>} {showTask&&<div className="modal-backdrop" onClick={()=>setShowTask(false)}><form className="modal" onSubmit={addTask} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><div className="eyebrow">NEW TO YOUR LIST</div><h2>Create a task</h2></div><button type="button" className="icon-btn" onClick={()=>setShowTask(false)}><X/></button></div><label>Task name<input required autoFocus placeholder="e.g. Revise chapter 3" value={newTask.title} onChange={e=>setNewTask({...newTask,title:e.target.value})}/></label><label>Subject<input list="subject-options" placeholder="e.g. Database Systems" value={newTask.subject} onChange={e=>setNewTask({...newTask,subject:e.target.value})}/></label><div className="form-row"><label>Due<select value={newTask.due} onChange={e=>setNewTask({...newTask,due:e.target.value})}><option>Today</option><option>Tomorrow</option><option>This week</option><option>Next week</option></select></label><label>Priority<select value={newTask.priority} onChange={e=>setNewTask({...newTask,priority:e.target.value})}><option>Low</option><option>Medium</option><option>High</option></select></label></div><button className="btn-primary modal-submit">Add to my tasks <ArrowRight size={15}/></button></form></div>}
  {showSession&&<div className="modal-backdrop" onClick={()=>{setShowSession(false);setEditingSession(null)}}><form className="modal" onSubmit={addSession} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><div className="eyebrow">BUILD YOUR ROUTINE</div><h2>{editingSession?'Edit study session':'Add a study session'}</h2></div><button type="button" className="icon-btn" onClick={()=>{setShowSession(false);setEditingSession(null)}}><X/></button></div><label>Subject or session name<input required autoFocus placeholder="e.g. Biology revision" value={newSession.title} onChange={e=>setNewSession({...newSession,title:e.target.value})}/></label><label>What will you study?<input placeholder="e.g. Chapter 4 practice" value={newSession.detail} onChange={e=>setNewSession({...newSession,detail:e.target.value})}/></label><div className="form-row"><label>Day<select value={newSession.day} onChange={e=>setNewSession({...newSession,day:e.target.value})}>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=><option key={day} value={day}>{day}</option>)}</select></label><label>Start time<input type="time" required value={newSession.time} onChange={e=>setNewSession({...newSession,time:e.target.value})}/></label></div><label>Duration<select value={newSession.length} onChange={e=>setNewSession({...newSession,length:e.target.value})}><option>25 min</option><option>45 min</option><option>60 min</option><option>90 min</option></select></label><button className="btn-primary modal-submit">{editingSession?'Save changes':'Save session'} <ArrowRight size={15}/></button></form></div>}
  {showExam&&<div className="modal-backdrop" onClick={()=>setShowExam(false)}><form className="modal" onSubmit={addExam} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><div className="eyebrow">PLAN AHEAD</div><h2>Add an exam</h2></div><button type="button" className="icon-btn" onClick={()=>setShowExam(false)}><X/></button></div><label>Subject<input list="subject-options" required autoFocus placeholder="e.g. Chemistry" value={newExam.subject} onChange={e=>setNewExam({...newExam,subject:e.target.value})}/></label><label>Exam date<input required type="date" value={newExam.date} onChange={e=>setNewExam({...newExam,date:e.target.value})}/></label><button className="btn-primary modal-submit">Save exam <ArrowRight size={15}/></button></form></div>}
  {toast&&<div className="toast" role="status" aria-live="polite"><CheckCircle2 size={17}/>{toast}</div>}</div>;
}
function Stat({icon:Icon,label,value,change,color}){return <div className="stat-card"><div className={`stat-icon ${color}`}><Icon size={19}/></div><div className="stat-info"><span>{label}</span><b>{value}</b><small>{change}</small></div></div>}
function TaskRow({task,onToggle,onDelete,onFocus}){return <div className={`task-row ${task.done?'is-done':''}`}><button type="button" className={`task-check ${task.done?'checked':''}`} aria-label={task.done?`Mark ${task.title} active`:`Mark ${task.title} complete`} aria-pressed={task.done} onClick={onToggle}>{task.done&&<Check size={13}/>}</button><div className="task-info"><b>{task.title}</b><small>{task.subject||'General'} <span></span> {task.due}</small></div><span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span>{onFocus&&<button type="button" className="icon-btn focus-task" aria-label={`Start focus for ${task.title}`} title="Start a focus session for this task" onClick={onFocus}><Timer size={15}/></button>}{onDelete&&<button type="button" className="icon-btn delete-task" aria-label={`Delete ${task.title}`} onClick={onDelete}><X size={15}/></button>}</div>}

createRoot(document.getElementById('root')).render(<App/>);


function FocusTimer({tasks,initialTaskId}) {
  const [mode, setMode] = useState(() => localStorage.getItem('sf-focus-mode') || 'Focus');
  const [seconds, setSeconds] = useState(() => {
    const saved = Number(localStorage.getItem('sf-focus-seconds'));
    return Number.isFinite(saved) && saved > 0 ? saved : 25 * 60;
  });
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState(initialTaskId ?? tasks[0]?.id ?? '');
  const todayKey = `sf-focus-completed-${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}-${String(new Date().getDate()).padStart(2,'0')}`;
  const [completedToday,setCompletedToday] = useState(() => {
    const saved = Number(localStorage.getItem(todayKey));
    return Number.isInteger(saved) && saved >= 0 ? saved : 0;
  });
  const duration = mode === 'Focus' ? 1500 : mode === 'Short break' ? 300 : 900;
  const ringColor = mode === 'Focus' ? '#258362' : '#4f6fcf';
  const ringTrack = 'var(--timer-track, #dce5df)';
  const time = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  const progress = Math.min(100, Math.max(0, (1 - seconds / duration) * 100));
  const selectedTask = tasks.find(task=>String(task.id)===String(selectedTaskId));

  useEffect(() => {
    localStorage.setItem('sf-focus-seconds', String(seconds));
  }, [seconds]);
  useEffect(() => {
    localStorage.setItem('sf-focus-mode', mode);
  }, [mode]);
  useEffect(() => {
    if(initialTaskId!==null&&initialTaskId!==undefined){
      setSelectedTaskId(initialTaskId);
    }
  },[initialTaskId]);
  useEffect(() => {
    if(!tasks.some(task=>String(task.id)===String(selectedTaskId))){
      setSelectedTaskId(tasks[0]?.id??'');
    }
  },[tasks,selectedTaskId]);
  useEffect(() => {
    localStorage.setItem(todayKey,String(completedToday));
  },[completedToday,todayKey]);

  useEffect(() => {
    if (!running) return undefined;
    const interval = window.setInterval(() => {
      setSeconds(current => {
        if (current <= 1) {
          window.clearInterval(interval);
          setRunning(false);
          setFinished(true);
          if(mode==='Focus') setCompletedToday(count=>count+1);
          return 0;
        }
        return current - 1;
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [running,mode]);

  const chooseMode = (nextMode, nextDuration) => {
    setRunning(false);
    setFinished(false);
    setMode(nextMode);
    setSeconds(nextDuration);
  };
  const reset = () => { setRunning(false); setFinished(false); setSeconds(duration); };

  return <>
    <div className="page-heading"><div><div className="eyebrow">DEEP WORK ZONE</div><h1 className="animated-title">Focus room</h1><p>One thing at a time. Give your learning your full attention.</p></div></div>
    <section className={`panel focus-panel ${running ? 'is-running' : ''}`}>
      <div className="focus-label"><span className="pulse"/> {running ? 'SESSION IN PROGRESS' : finished ? 'SESSION COMPLETE' : 'READY WHEN YOU ARE'}</div>
      <div className="focus-task-picker"><label htmlFor="focus-task">Focus on</label><select id="focus-task" value={selectedTask?String(selectedTask.id):''} disabled={running||tasks.length===0} onChange={event=>{const task=tasks.find(item=>String(item.id)===event.target.value);setSelectedTaskId(task?.id??'');}}><option value="">Choose a task</option>{tasks.map(task=><option key={task.id} value={String(task.id)}>{task.title}</option>)}</select><span className="focus-block-count">{completedToday} focus {completedToday===1?'block':'blocks'} today</span></div>
      {selectedTask&&<div className="focus-task-current"><span>UP NEXT</span><b>{selectedTask.title}</b><small>{selectedTask.subject||'General'}  {selectedTask.priority} priority</small></div>}
      <div className="focus-tabs">{[['Focus',1500],['Short break',300],['Long break',900]].map(([name,secondsValue]) => <button type="button" className={mode === name ? 'selected' : ''} aria-pressed={mode === name} onClick={() => chooseMode(name, secondsValue)} key={name}>{name}</button>)}</div>
      <div className="timer-ring" role="timer" aria-label={`${time} remaining`} style={{background:`conic-gradient(${ringColor} 0 ${progress}%, ${ringTrack} ${progress}% 100%)`}}><div><span>{time}</span><small>{mode.toUpperCase()} TIME</small></div></div>
      <div className="timer-controls"><button className="btn-primary" onClick={() => { setFinished(false); setRunning(value => value ? false : seconds > 0); }}>{running ? 'Pause session' : 'Start focusing'} {running ? <Timer size={16}/> : <Zap size={16}/>}</button><button className="btn-ghost" onClick={reset}>Reset</button></div>
      {finished && <p className="focus-complete" role="status">Great work! Your session is complete.</p>}
      <p className="focus-tip"><Sparkles size={15}/> Tip: Put your phone away and choose one clear goal for this session.</p>
    </section>
  </>;
}
