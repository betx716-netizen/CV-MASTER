import React, { useState, useRef } from 'react';
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Globe, 
  Briefcase, 
  GraduationCap, 
  Wrench, 
  Languages, 
  Heart, 
  Download, 
  Printer, 
  FileText,
  ArrowRight,
  Camera,
  ChevronLeft,
  Sparkles,
  Loader2,
  Palette,
  Layout,
  Award,
  Shield,
  Cpu,
  Columns,
  Type as FontIcon,
  Image as ImageIcon,
  Plus,
  Minus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";
import { toPng } from 'html-to-image';
import jsPDF from 'jspdf';
import { CVData, Experience, Education, CVStyle } from './types';

const INITIAL_DATA: CVData = {
  photo: '',
  firstName: '',
  lastName: '',
  jobTitle: '',
  email: '',
  phone: '',
  location: '',
  website: '',
  summary: '',
  experiences: [],
  education: [],
  skills: '',
  itTools: '',
  softSkills: '',
  languages: '',
  interests: '',
  style: 'modern',
  primaryColor: '#1B3A5C',
  paperSize: 'A4',
  fontSize: 14,
};

const PAPER_SIZES = [
  { id: 'A4', name: 'A4 (Standard)', desc: '210 x 297 mm' },
  { id: 'A3', name: 'A3 (Supérieur)', desc: '297 x 420 mm' },
];

const PAPER_DIMENSIONS = {
  A4: { width: '210mm', height: '297mm', pxWidth: 794, pxHeight: 1123 },
  A3: { width: '297mm', height: '420mm', pxWidth: 1123, pxHeight: 1587 },
};

const COLORS = [
  { name: 'Bleu Marine', value: '#1B3A5C' },
  { name: 'Émeraude', value: '#065F46' },
  { name: 'Rubis', value: '#991B1B' },
  { name: 'Ardoise', value: '#334155' },
  { name: 'Violet Royal', value: '#5B21B6' },
  { name: 'Noir Chic', value: '#000000' },
];

const STYLES: { id: CVStyle; name: string; icon: any }[] = [
  { id: 'modern', name: 'Moderne', icon: Layout },
  { id: 'elegant', name: 'Élégant', icon: Sparkles },
  { id: 'classic', name: 'Classique', icon: FileText },
  { id: 'minimalist', name: 'Minimaliste', icon: User },
  { id: 'creative', name: 'Créatif', icon: Award },
  { id: 'executive', name: 'Exécutif', icon: Shield },
  { id: 'technical', name: 'Technique', icon: Cpu },
  { id: 'compact', name: 'Compact', icon: Columns },
];

export default function App() {
  const [isStarted, setIsStarted] = useState(false);
  const [inputText, setInputText] = useState('');
  const [data, setData] = useState<CVData>(INITIAL_DATA);
  const [isGenerated, setIsGenerated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'error' | 'success'; onRetry?: () => void } | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cvRef = useRef<HTMLDivElement>(null);

  const LandingPage = () => (
    <div className="min-h-screen bg-[#050505] text-white overflow-hidden relative flex flex-col items-center justify-center font-sans selection:bg-[#C9A84C]/30">
      {/* Background 3D Elements */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#1B3A5C]/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-[#C9A84C]/10 rounded-full blur-[150px]"></div>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10"></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ rotateX: 5, rotateY: -5 }}
        style={{ perspective: 1000 }}
        className="relative z-10 text-center px-4 max-w-4xl cursor-default"
      >
        <motion.div 
          whileHover={{ scale: 1.1, rotateZ: 2, z: 50 }}
          className="inline-flex items-center justify-center p-6 bg-gradient-to-br from-[#C9A84C] to-[#9A7B2C] rounded-3xl mb-8 shadow-[0_20px_50px_rgba(201,168,76,0.2)]"
        >
          <Sparkles className="text-white" size={48} />
        </motion.div>
        
        <h1 className="text-7xl md:text-9xl font-black mb-6 tracking-tighter bg-clip-text text-transparent bg-gradient-to-b from-white to-stone-500 italic">
          MAGIC CV <span className="not-italic text-[#C9A84C]">AI</span>
        </h1>
        
        <p className="text-stone-400 text-xl md:text-2xl font-medium mb-12 max-w-2xl mx-auto leading-relaxed uppercase tracking-[0.2em]">
          Design du futur . Intelligence Artificielle . Succès Immédiat
        </p>

        <motion.button 
          whileHover={{ scale: 1.05, boxShadow: "0 0 40px rgba(201,168,76,0.4)" }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsStarted(true)}
          className="group relative px-16 py-8 bg-white text-[#050505] text-2xl font-black rounded-2xl transition-all shadow-[0_15px_40px_rgba(0,0,0,0.6)] flex items-center justify-center gap-4 mx-auto overflow-hidden"
        >
          <span className="relative z-10">GENERER MON CV</span>
          <ArrowRight className="relative z-10 group-hover:translate-x-2 transition-transform" size={28} />
          <div className="absolute inset-0 bg-[#C9A84C] scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500"></div>
        </motion.button>
      </motion.div>

      {/* Templates Preview 3D at bottom */}
      <div className="fixed bottom-[-150px] left-0 right-0 h-[500px] flex justify-center gap-12 px-12 overflow-visible pointer-events-none perspective-[2000px]">
        {STYLES.map((style, i) => (
          <motion.div
            key={style.id}
            initial={{ opacity: 0, rotateY: 45, rotateX: 20, z: -500 }}
            animate={{ 
              opacity: 1, 
              rotateY: -25, 
              rotateX: 15, 
              z: 0,
              y: [0, -40, 0] 
            }}
            transition={{ 
              delay: 0.5 + (i * 0.1),
              y: { repeat: Infinity, duration: 5 + i, ease: "easeInOut" }
            }}
            className="w-56 h-80 bg-gradient-to-b from-white/10 to-transparent backdrop-blur-2xl border border-white/20 rounded-3xl shadow-[0_30px_60px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col p-6 shrink-0"
            style={{ transformStyle: 'preserve-3d' }}
          >
            <div className="w-full h-40 bg-gradient-to-br from-[#1B3A5C] to-black rounded-2xl mb-6 flex items-center justify-center border border-white/10">
              <style.icon size={48} className="text-[#C9A84C]" />
            </div>
            <div className="space-y-3">
              <div className="h-2 w-full bg-white/20 rounded-full"></div>
              <div className="h-2 w-4/5 bg-white/10 rounded-full"></div>
              <div className="h-2 w-full bg-white/10 rounded-full"></div>
              <div className="h-2 w-3/4 bg-white/5 rounded-full"></div>
            </div>
            <p className="mt-auto text-xs font-black uppercase tracking-widest text-[#C9A84C] text-center">{style.name}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setData(prev => ({ ...prev, photo: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    setIsLoading(true);
    const maxRetries = 4;
    let retryCount = 0;

    const performGeneration = async (): Promise<any> => {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const result = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: `Tu es un consultant RH expert et un rédacteur professionnel de CV. Ton rôle est d'analyser l'ensemble des informations fournies et de décider toi-même comment les organiser, les formuler et les équilibrer pour créer un CV d'exception.

        MISSIONS DE L'EXPERT :
        1. ANALYSE STRATÉGIQUE : Détecte le secteur d'activité et adapte le ton :
           - Profil Technique : Vocabulaire précis, orienté expertise et outils.
           - Profil Créatif/Commercial : Ton dynamique, orienté résultats et impact.
        2. RÉCRÉATION DE CONTENU : Ne te contente pas d'extraire. Reformule les descriptions d'expériences en "phrases d'impact" (commençant par des verbes d'action, mettant en avant les accomplissements).
        3. HARMONISATION : Si une section est très riche, condense-la intelligemment. Si elle est pauvre, valorise les points forts ailleurs.
        4. CLASSIFICATION LOGIQUE : Regroupe les compétences (skills) de manière sémantique et logique (ex: Hard Skills, Soft Skills, Outils) pour une lecture fluide.
        5. SÉLECTION : Si une information est absente ou non pertinente, ne génère PAS la section correspondante dans l'objet JSON (laisse-la vide ou null).

        CONSIGNES DE NORMALISATION :
        - Dates/Périodes : Normalise au format "Mois Année - Mois Année" ou "Mois Année - Présent".
        - Traduis les termes comme "Present", "Now", "Current" en "Présent".
        - Assure-toi que les expériences sont classées de la plus récente à la plus ancienne.

        Texte du CV à analyser :
        ${inputText}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              firstName: { type: Type.STRING, description: "Prénom" },
              lastName: { type: Type.STRING, description: "Nom de famille" },
              jobTitle: { type: Type.STRING, description: "Titre du poste actuel ou visé" },
              email: { type: Type.STRING },
              phone: { type: Type.STRING },
              location: { type: Type.STRING, description: "Ville, Pays" },
              website: { type: Type.STRING, description: "Lien LinkedIn, Portfolio ou Site web" },
              summary: { type: Type.STRING, description: "Résumé professionnel accrocheur du profil, rédigé obligatoirement à la troisième personne (ex: 'Jean est un expert...'), en 3 phrases maximum." },
              presentation: { type: Type.STRING, description: "Une petite présentation personnalisée (2-3 phrases) vantant les mérites du candidat pour ce CV." },
              experiences: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    company: { type: Type.STRING, description: "Nom de l'entreprise" },
                    position: { type: Type.STRING, description: "Intitulé du poste" },
                    period: { type: Type.STRING, description: "Période normalisée (ex: Janvier 2020 - Présent)" },
                    description: { type: Type.STRING, description: "Missions et réalisations clés" }
                  }
                }
              },
              education: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    school: { type: Type.STRING, description: "Nom de l'établissement" },
                    degree: { type: Type.STRING, description: "Diplôme obtenu ou visé" },
                    year: { type: Type.STRING, description: "Année ou période d'études" }
                  }
                }
              },
              skills: { type: Type.STRING, description: "Compétences professionnelles/Hard skills, séparées par des virgules" },
              itTools: { type: Type.STRING, description: "Logiciels, outils informatiques, langages de programmation, séparés par des virgules" },
              softSkills: { type: Type.STRING, description: "Qualités, savoir-être, soft skills, séparés par des virgules" },
              languages: { type: Type.STRING, description: "Langues parlées et niveaux, séparés par des virgules" },
              interests: { type: Type.STRING, description: "Loisirs et centres d'intérêt" }
            },
            required: ["firstName", "lastName", "jobTitle", "presentation"]
          }
        }
      });
      return result;
    };

    try {
      let response;
      while (retryCount <= maxRetries) {
        try {
          response = await performGeneration();
          break;
        } catch (error: any) {
          const isRateLimit = error?.status === 429 || 
                             error?.message?.includes("429") || 
                             error?.message?.includes("RESOURCE_EXHAUSTED") ||
                             error?.message?.includes("high demand") ||
                             (error?.response?.status === 429);

          if (isRateLimit && retryCount < maxRetries) {
            retryCount++;
            // Exponential backoff: 2s, 4s, 8s, 16s
            const waitTime = Math.pow(2, retryCount) * 1000;
            console.warn(`Gemini API 429 error. Retrying in ${waitTime}ms... (Attempt ${retryCount}/${maxRetries})`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
            continue;
          }
          throw error;
        }
      }

      const parsedData = JSON.parse(response.text || '{}');
      
      setData(prev => ({
        ...prev,
        ...parsedData,
        photo: prev.photo
      }));
      setIsGenerated(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error: any) {
      console.error("Erreur lors de la génération du CV:", error);
      const isRateLimit = error?.status === 429 || 
                         error?.message?.includes("429") || 
                         error?.message?.includes("RESOURCE_EXHAUSTED") ||
                         error?.message?.includes("high demand") ||
                         (error?.response?.status === 429);

      if (isRateLimit) {
        setToast({ 
          message: "Le service est actuellement très sollicité (Limite de quota atteinte). Veuillez patienter une minute puis cliquer sur Réessayer.", 
          type: 'error',
          onRetry: () => handleGenerate(e)
        });
      } else {
        setToast({ 
          message: "Désolé, une erreur est survenue lors de l'analyse de votre texte. Veuillez vérifier votre connexion et réessayer.", 
          type: 'error',
          onRetry: () => handleGenerate(e)
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const downloadPdf = async () => {
    if (cvRef.current === null) return;
    setIsLoading(true);
    
    try {
      // html-to-image handles modern CSS (like oklch) much better than html2canvas
      // as it uses an SVG foreignObject rendering approach.
      const dataUrl = await toPng(cvRef.current, { 
        quality: 1, 
        pixelRatio: 3, // High definition
        backgroundColor: '#ffffff',
        style: {
          transform: 'none',
          boxShadow: 'none',
          margin: '0',
          padding: '0'
        }
      });
      
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: data.paperSize.toLowerCase() as any
      });
      
      const width = pdf.internal.pageSize.getWidth();
      const height = pdf.internal.pageSize.getHeight();
      
      pdf.addImage(dataUrl, 'PNG', 0, 0, width, height);
      pdf.save(`CV_${data.firstName || 'Candidat'}_${data.lastName || ''}.pdf`);
    } catch (err) {
      console.error('Erreur lors de la génération du PDF:', err);
      setToast({ 
        message: "Une erreur technique est survenue lors de la création du PDF. Nous essayons la méthode d'impression classique...", 
        type: 'error',
        onRetry: () => downloadPdf()
      });
      handlePrint(); 
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrint = () => {
    const dims = PAPER_DIMENSIONS[data.paperSize];
    // Ensure the style is applied before printing
    const style = document.createElement('style');
    style.id = 'print-style';
    style.innerHTML = `
      @media print {
        @page { 
          size: ${data.paperSize === 'A4' ? '210mm 297mm' : '297mm 420mm'}; 
          margin: 0; 
        }
        html, body { 
          height: 100%; 
          margin: 0 !important; 
          padding: 0 !important; 
          background: #fff !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        body * { 
          visibility: hidden !important; 
        }
        #cv-content, #cv-content * { 
          visibility: visible !important; 
        }
        #cv-content { 
          position: relative !important;
          width: ${dims.width} !important; 
          margin: 0 !important; 
          padding: 0 !important;
          box-shadow: none !important;
          border: none !important;
          z-index: 99999 !important;
          display: block !important;
        }
        .page-break {
          page-break-before: always !important;
          margin-top: 0 !important;
        }
        .cv-page {
          width: ${dims.width} !important;
          height: ${dims.height} !important;
          overflow: hidden !important;
          position: relative !important;
        }
        .no-print { display: none !important; }
      }
    `;
    document.head.appendChild(style);
    
    // Use a small timeout to ensure styles are applied
    setTimeout(() => {
      window.print();
      document.head.removeChild(style);
    }, 100);
  };

  const downloadPng = async () => {
    if (cvRef.current === null) return;
    try {
      const dims = PAPER_DIMENSIONS[data.paperSize];
      const width = dims.pxWidth;
      const height = dims.pxHeight;
      
      const dataUrl = await toPng(cvRef.current, { 
        cacheBust: true, 
        pixelRatio: 2,
        canvasWidth: width * 2,
        canvasHeight: height * 2,
        width: width,
        height: height,
        style: {
          transform: 'scale(1)',
          transformOrigin: 'top left',
          margin: '0',
          padding: '0',
        }
      });
      
      const link = document.createElement('a');
      link.download = `CV_${data.firstName}_${data.lastName}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Erreur lors de la génération du PNG', err);
      setToast({ 
        message: "Erreur lors de la génération de l'image. Essayez d'utiliser la fonction Imprimer > Enregistrer en PDF.", 
        type: 'error',
        onRetry: () => downloadPng()
      });
    }
  };

  const Toast = () => {
    if (!toast) return null;
    return (
      <AnimatePresence>
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 50, opacity: 0 }}
          className="fixed bottom-10 left-0 right-0 z-[100] flex justify-center px-4 no-print pointer-events-none"
        >
          <div className={`flex items-center gap-4 px-6 py-4 rounded-2xl shadow-2xl pointer-events-auto ${toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-[#065F46] text-white'}`}>
            <p className="font-bold text-sm tracking-tight">{toast.message}</p>
            {toast.onRetry && (
              <button 
                onClick={() => { toast.onRetry?.(); setToast(null); }}
                className="px-4 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-xs font-black uppercase transition-all whitespace-nowrap"
              >
                Réessayer
              </button>
            )}
            <button onClick={() => setToast(null)} className="opacity-50 hover:opacity-100 transition-opacity" aria-label="Fermer"><Plus size={20} className="rotate-45" /></button>
          </div>
        </motion.div>
      </AnimatePresence>
    );
  };

  const EditPanel = () => {
    if (!isEditMode) return null;
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 no-print"
      >
        <motion.div
          initial={{ scale: 0.95, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          className="bg-white w-full max-w-4xl max-h-[90vh] rounded-[3rem] shadow-2xl overflow-hidden flex flex-col"
        >
          <div className="p-8 border-b border-stone-100 flex justify-between items-center bg-stone-50">
            <h2 className="text-2xl font-black text-[#1B3A5C] uppercase tracking-tighter italic">Édition Manuelle</h2>
            <button onClick={() => setIsEditMode(false)} className="p-2 bg-stone-100 hover:bg-stone-200 rounded-full transition-all" aria-label="Fermer le mode édition">
              <Plus size={24} className="rotate-45" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-8 space-y-8">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                   <label className="text-xs font-black uppercase tracking-widest text-stone-400">Prénom</label>
                   <input value={data.firstName} onChange={e => setData(prev => ({...prev, firstName: e.target.value}))} className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#C9A84C]" />
                </div>
                <div className="space-y-2">
                   <label className="text-xs font-black uppercase tracking-widest text-stone-400">Nom</label>
                   <input value={data.lastName} onChange={e => setData(prev => ({...prev, lastName: e.target.value}))} className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#C9A84C]" />
                </div>
                <div className="space-y-2 md:col-span-2">
                   <label className="text-xs font-black uppercase tracking-widest text-stone-400">Titre du poste</label>
                   <input value={data.jobTitle} onChange={e => setData(prev => ({...prev, jobTitle: e.target.value}))} className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#C9A84C]" />
                </div>
                <div className="space-y-2 md:col-span-2">
                   <label className="text-xs font-black uppercase tracking-widest text-stone-400">Résumé</label>
                   <textarea value={data.summary} onChange={e => setData(prev => ({...prev, summary: e.target.value}))} rows={4} className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#C9A84C] resize-none" />
                </div>
                <div className="space-y-2 md:col-span-2">
                   <label className="text-xs font-black uppercase tracking-widest text-stone-400">Compétences Techniques (Hard Skills)</label>
                   <input value={data.skills} onChange={e => setData(prev => ({...prev, skills: e.target.value}))} className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#C9A84C]" />
                </div>
                <div className="space-y-2 md:col-span-2">
                   <label className="text-xs font-black uppercase tracking-widest text-stone-400">Outils Informatiques & Logiciels</label>
                   <input value={data.itTools || ''} onChange={e => setData(prev => ({...prev, itTools: e.target.value}))} className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#C9A84C]" />
                </div>
                <div className="space-y-2 md:col-span-2">
                   <label className="text-xs font-black uppercase tracking-widest text-stone-400">Qualités & Soft Skills</label>
                   <input value={data.softSkills || ''} onChange={e => setData(prev => ({...prev, softSkills: e.target.value}))} className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#C9A84C]" />
                </div>
                <div className="space-y-2">
                   <label className="text-xs font-black uppercase tracking-widest text-stone-400">Langues</label>
                   <input value={data.languages || ''} onChange={e => setData(prev => ({...prev, languages: e.target.value}))} className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#C9A84C]" />
                </div>
                <div className="space-y-2">
                   <label className="text-xs font-black uppercase tracking-widest text-stone-400">Centres d'intérêt</label>
                   <input value={data.interests || ''} onChange={e => setData(prev => ({...prev, interests: e.target.value}))} className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#C9A84C]" />
                </div>
             </div>
             
             <div className="space-y-6">
                <div className="flex justify-between items-center border-b pb-2">
                   <h3 className="font-black uppercase tracking-tight text-[#1B3A5C]">Expériences</h3>
                   <button onClick={() => setData(prev => ({...prev, experiences: [...prev.experiences, { company: '', position: '', period: '', description: '' }]}))} className="flex items-center gap-2 text-xs font-bold text-[#C9A84C]">
                      <Plus size={14} /> Ajouter
                   </button>
                </div>
                <div className="grid grid-cols-1 gap-4">
                  {data.experiences.map((exp, i) => (
                    <div key={i} className="p-6 bg-stone-50 rounded-2xl space-y-4 border border-stone-100 relative group">
                      <button onClick={() => setData(prev => ({...prev, experiences: prev.experiences.filter((_, idx) => idx !== i)}))} className="absolute top-4 right-4 text-red-400 opacity-0 group-hover:opacity-100 transition-opacity" aria-label="Supprimer cette expérience"><Plus size={20} className="rotate-45" /></button>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <input value={exp.company} placeholder="Entreprise" onChange={e => {
                          const newExp = [...data.experiences];
                          newExp[i].company = e.target.value;
                          setData(prev => ({...prev, experiences: newExp}));
                        }} className="w-full px-4 py-2 border border-stone-200 rounded-xl" />
                        <input value={exp.position} placeholder="Poste" onChange={e => {
                          const newExp = [...data.experiences];
                          newExp[i].position = e.target.value;
                          setData(prev => ({...prev, experiences: newExp}));
                        }} className="w-full px-4 py-2 border border-stone-200 rounded-xl" />
                        <input value={exp.period} placeholder="Période" onChange={e => {
                          const newExp = [...data.experiences];
                          newExp[i].period = e.target.value;
                          setData(prev => ({...prev, experiences: newExp}));
                        }} className="w-full px-4 py-2 border border-stone-200 rounded-xl" />
                      </div>
                      <textarea value={exp.description} placeholder="Description des missions" rows={3} onChange={e => {
                          const newExp = [...data.experiences];
                          newExp[i].description = e.target.value;
                          setData(prev => ({...prev, experiences: newExp}));
                        }} className="w-full px-4 py-2 border border-stone-200 rounded-xl resize-none" />
                    </div>
                  ))}
                </div>
             </div>

             <div className="space-y-6">
                <div className="flex justify-between items-center border-b pb-2">
                   <h3 className="font-black uppercase tracking-tight text-[#1B3A5C]">Formation</h3>
                   <button onClick={() => setData(prev => ({...prev, education: [...prev.education, { school: '', degree: '', year: '' }]}))} className="flex items-center gap-2 text-xs font-bold text-[#C9A84C]">
                      <Plus size={14} /> Ajouter
                   </button>
                </div>
                <div className="grid grid-cols-1 gap-4">
                  {data.education.map((edu, i) => (
                    <div key={i} className="p-6 bg-stone-50 rounded-2xl space-y-4 border border-stone-100 relative group">
                      <button onClick={() => setData(prev => ({...prev, education: prev.education.filter((_, idx) => idx !== i)}))} className="absolute top-4 right-4 text-red-400 opacity-0 group-hover:opacity-100 transition-opacity" aria-label="Supprimer cette formation"><Plus size={20} className="rotate-45" /></button>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <input value={edu.school} placeholder="École/Établissement" onChange={e => {
                          const newEdu = [...data.education];
                          newEdu[i].school = e.target.value;
                          setData(prev => ({...prev, education: newEdu}));
                        }} className="w-full px-4 py-2 border border-stone-200 rounded-xl" />
                        <input value={edu.degree} placeholder="Diplôme/Filière" onChange={e => {
                          const newEdu = [...data.education];
                          newEdu[i].degree = e.target.value;
                          setData(prev => ({...prev, education: newEdu}));
                        }} className="w-full px-4 py-2 border border-stone-200 rounded-xl" />
                        <input value={edu.year} placeholder="Année" onChange={e => {
                          const newEdu = [...data.education];
                          newEdu[i].year = e.target.value;
                          setData(prev => ({...prev, education: newEdu}));
                        }} className="w-full px-4 py-2 border border-stone-200 rounded-xl" />
                      </div>
                    </div>
                  ))}
                </div>
             </div>
          </div>
          <div className="p-8 bg-stone-50 border-t border-stone-100 flex justify-end">
             <button onClick={() => setIsEditMode(false)} className="px-10 py-4 bg-[#1B3A5C] text-white font-black rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all">TERMINER L'ÉDITION</button>
          </div>
        </motion.div>
      </motion.div>
    );
  };

  const downloadHTML = () => {
    const element = document.getElementById('cv-content');
    if (!element) return;
    
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <title>CV - ${data.firstName} ${data.lastName}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
            body { font-family: 'Inter', sans-serif; }
            @media print {
              .no-print { display: none; }
              body { margin: 0; padding: 0; }
            }
          </style>
        </head>
        <body>
          ${element.innerHTML}
        </body>
      </html>
    `;
    
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CV_${data.firstName}_${data.lastName}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveToGoogleDocs = () => {
    setToast({
      message: "Pour Google Docs : Téléchargez le HTML, puis importez-le dans Google Drive.",
      type: 'success'
    });
  };

  const renderModernStyle = () => {
    const dims = PAPER_DIMENSIONS[data.paperSize];
    const bs = data.fontSize;
    const c = data.primaryColor;
    const gold = '#C9A84C';

    const exps = data.experiences.filter(e => e.company || e.position);
    const hasP1Sidebar = !!(data.photo || data.summary || (data.education && data.education.filter(e => e.school || e.degree).length > 0) || (data.languages && data.languages.trim()));

    const EXP_P1 = hasP1Sidebar ? 3 : 6;
    const EXP_PN_FULL = 6;
    const EXP_PN_SIDE = 4;

    const secondaryBlocks: React.ReactNode[] = [];
    const sideContent: React.ReactNode[] = [];
    
    if (data.softSkills || data.interests) {
      sideContent.push(
        <section key="atouts">
          <h3 className="font-black uppercase tracking-[0.2em] mb-4 pb-1.5 border-b-2"
            style={{ color: c, borderColor: gold, fontSize: bs * 0.9 }}>Atouts & Loisirs</h3>
          <div className="flex flex-wrap gap-2">
            {data.softSkills && data.softSkills.split(',').filter(s => s.trim()).map((skill, i) => (
              <span key={`soft-${i}`} className="px-2 py-1 bg-white border border-stone-100 rounded text-stone-500 font-bold" style={{ fontSize: bs * 0.65 }}>
                {skill.trim()}
              </span>
            ))}
            {data.interests && data.interests.split(',').filter(it => it.trim()).map((interest, i) => (
              <span key={`int-${i}`} className="text-stone-400 italic" style={{ fontSize: bs * 0.65 }}>#{interest.trim()}</span>
            ))}
          </div>
        </section>
      );
    }
    
    if (data.itTools && data.itTools.trim()) {
      sideContent.push(
        <section key="outils">
          <h3 className="font-black uppercase tracking-[0.2em] mb-4 pb-1.5 border-b-2"
            style={{ color: c, borderColor: gold, fontSize: bs * 0.9 }}>Outils</h3>
          <div className="flex flex-wrap gap-2">
            {data.itTools.split(',').filter(t => t.trim()).map((tool, i) => (
              <span key={i} className="px-3 py-1 bg-stone-900 text-white rounded font-black uppercase tracking-tighter" style={{ fontSize: bs * 0.6 }}>
                {tool.trim()}
              </span>
            ))}
          </div>
        </section>
      );
    }

    if (sideContent.length > 0) {
      secondaryBlocks.push(<div className="flex flex-col gap-10">{sideContent}</div>);
    }

    const pages: { slice: typeof exps; leftSection: React.ReactNode | null; isFullWidth: boolean }[] = [];
    pages.push({ 
      slice: exps.slice(0, EXP_P1), 
      leftSection: null, 
      isFullWidth: !hasP1Sidebar 
    });

    let cursor = EXP_P1;
    let secIdx = 0;
    while (cursor < exps.length || secIdx < secondaryBlocks.length) {
      const leftSec = secondaryBlocks[secIdx] || null;
      const hasSecondary = leftSec !== null;
      let sliceCount = hasSecondary ? EXP_PN_SIDE : EXP_PN_FULL;
      const isFull = !hasSecondary;
      const slice = cursor < exps.length ? exps.slice(cursor, cursor + sliceCount) : [];
      pages.push({ slice, leftSection: leftSec, isFullWidth: isFull });
      cursor += sliceCount;
      secIdx++;
      if (pages.length > 20) break;
    }

    const totalPages = pages.length;

    const ExpBlock = ({ slice, label, isFull }: { slice: typeof exps; label: string; isFull: boolean }) => (
      <section className={isFull ? "w-full" : ""}>
        <h3 className="font-black uppercase tracking-[0.2em] mb-6"
          style={{ color: c, fontSize: bs }}>
          {label}
        </h3>
        <div className={`space-y-8 ${isFull ? "grid grid-cols-1 gap-y-10" : "border-l-2 pl-8"}`} style={isFull ? {} : { borderColor: `${c}15` }}>
          {slice.map((exp, i) => (
            <div key={i} className={`relative ${isFull ? "max-w-4xl mx-auto w-full" : ""}`}>
              {!isFull && (
                <div className="absolute -left-[41px] top-1 w-4 h-4 rounded-full border-4 border-white shadow-md"
                  style={{ backgroundColor: gold }} />
              )}
              <div className="flex justify-between items-start mb-1 gap-2">
                <h4 className="font-bold leading-tight" style={{ color: c, fontSize: bs * 1.1 }}>{exp.position}</h4>
                <span className="font-black uppercase tracking-widest shrink-0 px-2 py-0.5 rounded-full"
                  style={{ color: gold, backgroundColor: `${gold}12`, fontSize: bs * 0.62 }}>
                  {exp.period}
                </span>
              </div>
              <p className="font-black uppercase tracking-widest mb-2 opacity-40"
                style={{ fontSize: bs * 0.75 }}>{exp.company}</p>
              <p className="text-stone-600 leading-relaxed whitespace-pre-line text-justify"
                style={{ fontSize: bs * 0.88 }}>{exp.description}</p>
            </div>
          ))}
        </div>
      </section>
    );

    return (
      <div id="cv-content" ref={cvRef} className="font-sans text-stone-800 shrink-0 flex flex-col items-center">
        {pages.map((page, pIdx) => {
          const pageNum = pIdx + 1;
          const isP1 = pageNum === 1;

          return (
            <div key={pageNum}
              className={`mx-auto bg-white shadow-2xl flex flex-col print:shadow-none overflow-hidden shrink-0 ${pageNum > 1 ? 'mt-8 print:mt-0' : ''}`}
              style={{ width: dims.width, height: dims.height, minHeight: dims.height, pageBreakBefore: pageNum > 1 ? 'always' : 'auto' }}>
              
              {isP1 ? (
                <header className="relative flex items-center px-12 overflow-hidden shrink-0"
                  style={{ height: '192px', backgroundColor: c }}>
                  <div className="absolute top-0 right-0 w-1/2 h-full bg-white opacity-5 skew-x-[30deg] translate-x-1/2" />
                  <div className="relative z-10 flex items-center gap-10 w-full text-white">
                    <div className="w-32 h-32 rounded-full border-4 shadow-2xl overflow-hidden bg-stone-200 shrink-0"
                      style={{ borderColor: gold }}>
                      {data.photo
                        ? <img src={data.photo} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        : <div className="w-full h-full flex items-center justify-center" style={{ color: c }}><User size={48} /></div>}
                    </div>
                    <div className="flex flex-col gap-1">
                      <h1 className="font-black uppercase tracking-tighter" style={{ fontSize: bs * 2.2 }}>
                        {data.firstName} <span style={{ color: gold }}>{data.lastName}</span>
                      </h1>
                      <h2 className="font-bold tracking-widest uppercase opacity-80" style={{ fontSize: bs * 1.3 }}>
                        {data.jobTitle}
                      </h2>
                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-bold" style={{ fontSize: bs * 0.78 }}>
                        {data.phone    && <span className="flex items-center gap-1.5"><Phone size={12} style={{ color: gold }} /> {data.phone}</span>}
                        {data.email    && <span className="flex items-center gap-1.5"><Mail size={12} style={{ color: gold }} /> {data.email}</span>}
                        {data.location && <span className="flex items-center gap-1.5"><MapPin size={12} style={{ color: gold }} /> {data.location}</span>}
                      </div>
                    </div>
                  </div>
                </header>
              ) : (
                <div className="shrink-0 flex flex-col">
                  <div className="h-3 w-full" style={{ backgroundColor: c }} />
                  <div className="px-10 py-4 flex items-center justify-between border-b"
                    style={{ borderColor: `${c}15` }}>
                    <div>
                      <p className="font-black uppercase tracking-widest text-stone-300"
                        style={{ fontSize: bs * 0.65 }}>Suite du CV</p>
                      <p className="font-black uppercase tracking-tight" style={{ color: c, fontSize: bs * 1.1 }}>
                        {data.firstName} {data.lastName}
                        <span className="font-medium opacity-50 ml-2" style={{ fontSize: bs * 0.8 }}>
                          — {data.jobTitle}
                        </span>
                      </p>
                    </div>
                    <span className="text-[10px] font-black tracking-widest opacity-30">
                      Page {pageNum} / {totalPages}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex flex-1 overflow-hidden" style={{ fontSize: `${bs}px` }}>
                {page.isFullWidth ? (
                  <div className="w-full px-12 py-10 flex flex-col gap-7 overflow-hidden">
                    {page.slice.length > 0 && (
                      <ExpBlock
                        slice={page.slice}
                        label={`Expériences Professionnelles (${pageNum}/${totalPages})`}
                        isFull={true}
                      />
                    )}
                  </div>
                ) : (
                  <>
                    <div className="w-[40%] px-8 py-8 flex flex-col gap-7 border-r border-stone-100 bg-stone-50 overflow-hidden">
                      {isP1 ? (
                        <>
                          {data.summary && (
                            <section>
                              <div className="flex items-center gap-2 mb-3">
                                <Sparkles size={14} style={{ color: gold }} />
                                <h3 className="font-black uppercase tracking-tight" style={{ color: c, fontSize: bs * 1.1 }}>
                                  Présentation
                                </h3>
                              </div>
                              <p className="leading-relaxed text-stone-600 italic" style={{ fontSize: bs * 0.9 }}>{data.summary}</p>
                            </section>
                          )}
                          {data.education.filter(e => e.school || e.degree).length > 0 && (
                            <section>
                              <h3 className="font-black uppercase tracking-[0.2em] mb-3 pb-1.5 border-b-2"
                                style={{ color: c, borderColor: gold, fontSize: bs * 0.9 }}>Formation</h3>
                              <div className="space-y-3">
                                {data.education.filter(e => e.school || e.degree).map((edu, i) => (
                                  <div key={i}>
                                    <p className="font-black uppercase mb-0.5" style={{ color: gold, fontSize: bs * 0.72 }}>{edu.year}</p>
                                    <p className="font-bold text-stone-800 leading-tight" style={{ fontSize: bs * 0.9 }}>{edu.degree}</p>
                                    <p className="font-medium text-stone-400 italic" style={{ fontSize: bs * 0.72 }}>{edu.school}</p>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}
                          {data.languages && (
                            <section>
                              <h3 className="font-black uppercase tracking-[0.2em] mb-3 pb-1.5 border-b-2"
                                style={{ color: c, borderColor: gold, fontSize: bs * 0.9 }}>Langues</h3>
                              <div className="space-y-2">
                                {data.languages.split(',').map((lang, i) => (
                                  <div key={i} className="flex justify-between items-center bg-white px-2.5 py-1.5 rounded-lg border border-stone-100 shadow-sm">
                                    <span className="font-bold text-stone-700 uppercase" style={{ fontSize: bs * 0.75 }}>{lang.trim()}</span>
                                    <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: gold }} />
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}
                        </>
                      ) : (
                        page.leftSection || (
                          <div className="flex flex-col items-center justify-center h-full opacity-10">
                            <Sparkles size={48} />
                          </div>
                        )
                      )}
                    </div>
                    <div className="w-[60%] px-8 py-8 flex flex-col gap-7 overflow-hidden">
                      {isP1 && data.skills && (
                        <section>
                          <h3 className="font-black uppercase tracking-[0.2em] mb-3" style={{ color: c, fontSize: bs * 0.9 }}>
                            Compétences
                          </h3>
                          <div className="flex flex-wrap gap-1.5">
                            {data.skills.split(',').map((skill, i) => (
                              <span key={i} className="font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-stone-100 text-stone-600"
                                style={{ fontSize: bs * 0.68 }}>{skill.trim()}</span>
                            ))}
                          </div>
                        </section>
                      )}
                      {page.slice.length > 0 && (
                        <ExpBlock
                          slice={page.slice}
                          label={totalPages === 1 ? 'Expériences Professionnelles' : `Expériences Professionnelles (${pageNum}/${totalPages})`}
                          isFull={false}
                        />
                      )}
                    </div>
                  </>
                )}
              </div>

              <footer className="h-10 flex items-center justify-between px-10 text-white shrink-0"
                style={{ backgroundColor: c }}>
                <span className="text-[10px] font-black tracking-widest uppercase">
                  {data.website || `${data.firstName} ${data.lastName}`}
                </span>
                <span className="text-[10px] font-bold opacity-60">Page {pageNum} / {totalPages}</span>
              </footer>
            </div>
          );
        })}
      </div>
    );
  };


  const renderClassicStyle = () => {
    const dims = PAPER_DIMENSIONS[data.paperSize];
    const bs = data.fontSize;
    const c = data.primaryColor;

    const exps = data.experiences.filter(e => e.company || e.position);
    const hasP1Sidebar = !!(data.photo || data.summary || (data.education && data.education.filter(e => e.school || e.degree).length > 0) || (data.languages && data.languages.trim()));

    const EXP_P1 = hasP1Sidebar ? 3 : 6;
    const EXP_PN_FULL = 6;
    const EXP_PN_SIDE = 4;

    const secondaryBlocks: React.ReactNode[] = [];
    const sideContent: React.ReactNode[] = [];

    if (data.softSkills || data.interests) {
      sideContent.push(
        <section key="atouts">
          <h3 className="font-black uppercase tracking-widest mb-4 border-b-2 pb-2" style={{ color: c, borderColor: c, fontSize: bs }}>ATOUTS & LOISIRS</h3>
          <p className="leading-relaxed text-stone-700 italic" style={{ fontSize: bs * 0.9 }}>
            {data.softSkills} {data.interests && data.interests.trim() && ` | ${data.interests}`}
          </p>
        </section>
      );
    }
    if (data.itTools && data.itTools.trim()) {
      sideContent.push(
        <section key="outils">
          <h3 className="font-black uppercase tracking-widest mb-4 border-b-2 pb-2" style={{ color: c, borderColor: c, fontSize: bs }}>OUTILS INFORMATIQUES</h3>
          <div className="flex flex-wrap gap-2">
            {data.itTools.split(',').filter(t => t.trim()).map((tool, i) => (
              <span key={i} className="font-bold border-b border-stone-200" style={{ fontSize: bs * 0.8 }}>{tool.trim()}</span>
            ))}
          </div>
        </section>
      );
    }

    if (sideContent.length > 0) {
      secondaryBlocks.push(<div className="flex flex-col gap-10">{sideContent}</div>);
    }

    const pages: { slice: typeof exps; leftSection: React.ReactNode | null; isFullWidth: boolean }[] = [];
    pages.push({ 
      slice: exps.slice(0, EXP_P1), 
      leftSection: null, 
      isFullWidth: !hasP1Sidebar 
    });

    let cursor = EXP_P1;
    let secIdx = 0;
    while (cursor < exps.length || secIdx < secondaryBlocks.length) {
      const leftSec = secondaryBlocks[secIdx] || null;
      const hasSecondary = leftSec !== null;
      let sliceCount = hasSecondary ? EXP_PN_SIDE : EXP_PN_FULL;
      const isFull = !hasSecondary;
      const slice = cursor < exps.length ? exps.slice(cursor, cursor + sliceCount) : [];
      pages.push({ slice, leftSection: leftSec, isFullWidth: isFull });
      cursor += sliceCount;
      secIdx++;
      if (pages.length > 20) break;
    }

    const totalPages = pages.length;

    const ExpBlock = ({ slice, label, isFull }: { slice: typeof exps; label: string; isFull: boolean }) => (
      <section className={isFull ? "w-full" : ""}>
        <h3 className="font-black uppercase tracking-widest mb-8 border-b-2 pb-2" style={{ color: c, borderColor: c, fontSize: bs }}>
          {label}
        </h3>
        <div className={`space-y-10 ${isFull ? "grid grid-cols-1 gap-y-10" : ""}`}>
          {slice.map((exp, i) => (
            <div key={i} className={`border-l-4 pl-6 ${isFull ? "max-w-4xl mx-auto w-full" : ""}`} style={{ borderColor: `${c}20` }}>
              <div className="flex justify-between items-baseline mb-2">
                <h4 className="font-bold text-stone-900 leading-tight" style={{ fontSize: bs * 1.2 }}>{exp.position}</h4>
                <span className="font-black uppercase tracking-tighter opacity-50" style={{ fontSize: bs * 0.7 }}>{exp.period}</span>
              </div>
              <p className="font-bold uppercase tracking-widest mb-3" style={{ color: c, fontSize: bs * 0.9 }}>{exp.company}</p>
              <p className="text-stone-700 leading-[1.8] text-justify whitespace-pre-line" style={{ fontSize: bs * 0.9 }}>{exp.description}</p>
            </div>
          ))}
        </div>
      </section>
    );

    return (
      <div id="cv-content" ref={cvRef} className="font-serif text-stone-900 shrink-0 flex flex-col items-center">
        {pages.map((page, pIdx) => {
          const pageNum = pIdx + 1;
          const isP1 = pageNum === 1;

          return (
            <div key={pageNum}
              className={`mx-auto bg-white shadow-2xl flex flex-col print:shadow-none overflow-hidden shrink-0 ${pageNum > 1 ? 'mt-8 print:mt-0' : ''}`}
              style={{ width: dims.width, height: dims.height, minHeight: dims.height, pageBreakBefore: pageNum > 1 ? 'always' : 'auto' }}>
              
              {isP1 ? (
                <header className="h-48 flex flex-col items-center justify-center px-12 border-b-4 bg-stone-50/50" style={{ borderColor: c }}>
                  <h1 className="font-bold uppercase tracking-[0.2em] mb-2 text-center" style={{ color: c, fontSize: bs * 2.5 }}>{data.firstName} {data.lastName}</h1>
                  <h2 className="font-semibold uppercase tracking-[0.1em] opacity-80 mb-6 text-center" style={{ fontSize: bs * 1.5 }}>{data.jobTitle}</h2>
                  <div className="flex flex-wrap justify-center gap-x-8 gap-y-2 font-bold opacity-70" style={{ fontSize: bs * 0.8 }}>
                    {data.email && <span className="flex items-center gap-2"><Mail size={14} /> {data.email}</span>}
                    {data.phone && <span className="flex items-center gap-2"><Phone size={14} /> {data.phone}</span>}
                    {data.location && <span className="flex items-center gap-2"><MapPin size={14} /> {data.location}</span>}
                  </div>
                </header>
              ) : (
                <div className="shrink-0 flex flex-col">
                  <header className="h-20 flex flex-col items-center justify-center border-b-2 bg-stone-50/30" style={{ borderColor: `${c}20` }}>
                    <h2 className="font-bold uppercase tracking-widest opacity-60" style={{ fontSize: bs * 0.8 }}>{data.firstName} {data.lastName} — Page {pageNum}</h2>
                  </header>
                </div>
              )}

              <div className="flex flex-1 overflow-hidden" style={{ fontSize: `${bs}px` }}>
                {page.isFullWidth ? (
                  <div className="w-full px-16 py-12 flex flex-col gap-10 overflow-hidden">
                    {isP1 && data.skills && data.skills.trim() && (
                      <section className="max-w-4xl mx-auto w-full px-4">
                        <h3 className="font-black uppercase tracking-widest mb-4 border-b-2 pb-2" style={{ color: c, borderColor: c, fontSize: bs }}>COMPÉTENCES</h3>
                        <div className="flex flex-wrap gap-2">
                           {data.skills.split(',').filter(s => s.trim()).map((skill, i) => (
                             <span key={i} className="font-bold border px-2 py-1 bg-stone-50/50 rounded" style={{ fontSize: bs * 0.75 }}>{skill.trim()}</span>
                           ))}
                        </div>
                      </section>
                    )}
                    {page.slice.length > 0 && (
                      <ExpBlock
                        slice={page.slice}
                        label={isP1 ? "EXPÉRIENCES" : `EXPÉRIENCES (${pageNum}/${totalPages})`}
                        isFull={true}
                      />
                    )}
                  </div>
                ) : (
                  <>
                    <div className="w-[40%] px-10 py-10 flex flex-col gap-10 border-r-2 bg-stone-50/10 overflow-hidden" style={{ borderColor: `${c}10` }}>
                      {isP1 ? (
                        <>
                          <div className="flex justify-center mb-4">
                            <div className="w-32 h-32 rounded-full border-4 overflow-hidden bg-stone-100" style={{ borderColor: c }}>
                              {data.photo ? (
                                <img src={data.photo} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center" style={{ color: c }}><User size={48} /></div>
                              )}
                            </div>
                          </div>
                          {data.summary && (
                            <section>
                              <h3 className="font-black uppercase tracking-widest mb-4 border-b-2 pb-2" style={{ color: c, borderColor: c, fontSize: bs }}>PRÉSENTATION</h3>
                              <p className="leading-relaxed text-stone-700 text-justify italic" style={{ fontSize: bs }}>{data.summary}</p>
                            </section>
                          )}
                          {data.education.filter(e => e.school || e.degree).length > 0 && (
                            <section>
                              <h3 className="font-black uppercase tracking-widest mb-4 border-b-2 pb-2" style={{ color: c, borderColor: c, fontSize: bs }}>FORMATION</h3>
                              <div className="space-y-4">
                                {data.education.filter(e => e.school || e.degree).map((edu, i) => (
                                  <div key={i}>
                                    <p className="font-bold" style={{ color: c, fontSize: bs }}>{edu.degree}</p>
                                    <p className="font-semibold opacity-60 uppercase" style={{ fontSize: bs * 0.8 }}>{edu.school}</p>
                                    <p className="font-bold italic" style={{ fontSize: bs * 0.7 }}>{edu.year}</p>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}
                          {data.languages && (
                            <section>
                              <h3 className="font-black uppercase tracking-widest mb-4 border-b-2 pb-2" style={{ color: c, borderColor: c, fontSize: bs }}>LANGUES</h3>
                              <ul className="space-y-2 font-bold divide-y divide-stone-100" style={{ fontSize: bs * 0.8 }}>
                                {data.languages.split(',').filter(l => l.trim()).map((lang, i) => (
                                  <li key={i} className="py-2 flex justify-between">{lang.trim()}</li>
                                ))}
                              </ul>
                            </section>
                          )}
                        </>
                      ) : (
                        page.leftSection || (
                          <div className="flex flex-col items-center justify-center h-full opacity-10">
                            <GraduationCap size={48} />
                          </div>
                        )
                      )}
                    </div>
                    <div className="w-[60%] px-10 py-10 flex flex-col gap-10 overflow-hidden">
                      {isP1 && data.skills && (
                        <section>
                          <h3 className="font-black uppercase tracking-widest mb-4 border-b-2 pb-2" style={{ color: c, borderColor: c, fontSize: bs }}>COMPÉTENCES</h3>
                          <div className="flex flex-wrap gap-2">
                             {data.skills.split(',').filter(s => s.trim()).map((skill, i) => (
                               <span key={i} className="font-bold border px-2 py-1 bg-stone-50/50 rounded" style={{ fontSize: bs * 0.75 }}>{skill.trim()}</span>
                             ))}
                          </div>
                        </section>
                      )}
                      {page.slice.length > 0 && (
                        <ExpBlock
                          slice={page.slice}
                          label={totalPages === 1 ? 'EXPÉRIENCES' : `EXPÉRIENCES (${pageNum}/${totalPages})`}
                          isFull={false}
                        />
                      )}
                    </div>
                  </>
                )}
              </div>

              <footer className="h-12 flex items-center justify-center text-white text-[10px] font-bold tracking-[0.3em] uppercase mt-auto shrink-0" style={{ backgroundColor: c }}>
                {data.website || `${data.firstName} ${data.lastName}`} — Page {pageNum} / {totalPages}
              </footer>
            </div>
          );
        })}
      </div>
    );
  };

  const renderMinimalistStyle = () => {
    const dims = PAPER_DIMENSIONS[data.paperSize];
    const bs = data.fontSize;
    const c = data.primaryColor || '#1B3A5C';

    const exps = data.experiences.filter(e => e.company || e.position);
    const hasP1Sidebar = !!(data.photo || data.summary || (data.education && data.education.filter(e => e.school || e.degree).length > 0) || (data.languages && data.languages.trim()));

    const EXP_P1 = hasP1Sidebar ? 3 : 6;
    const EXP_PN_FULL = 6;
    const EXP_PN_SIDE = 4;

    const secondaryBlocks: React.ReactNode[] = [];
    const sideContent: React.ReactNode[] = [];

    if (data.skills && data.skills.trim()) {
      sideContent.push(
        <section key="skills">
          <h3 className="uppercase tracking-[0.3em] font-black mb-4 opacity-20" style={{ fontSize: bs * 0.7 }}>Compétences</h3>
          <div className="flex flex-wrap gap-2">
            {data.skills.split(',').filter(s => s.trim()).map((skill, i) => (
              <span key={i} className="font-bold border-b border-stone-200 py-1 text-stone-500 uppercase tracking-tighter" style={{ fontSize: bs * 0.75 }}>{skill.trim()}</span>
            ))}
          </div>
        </section>
      );
    }
    if ((data.softSkills && data.softSkills.trim()) || (data.interests && data.interests.trim())) {
      sideContent.push(
        <section key="atouts">
          <h3 className="uppercase tracking-[0.3em] font-black mb-4 opacity-20" style={{ fontSize: bs * 0.7 }}>Atouts & Loisirs</h3>
          <div className="flex flex-wrap gap-2">
            {data.softSkills && data.softSkills.split(',').filter(s => s.trim()).map((skill, i) => (
              <span key={`soft-${i}`} className="font-bold border-b border-stone-100 py-1 text-stone-400 uppercase" style={{ fontSize: bs * 0.7 }}>{skill.trim()}</span>
            ))}
            {data.interests && data.interests.split(',').filter(it => it.trim()).map((interest, i) => (
              <span key={`int-${i}`} className="font-medium text-stone-300 italic" style={{ fontSize: bs * 0.7 }}>{interest.trim()}</span>
            ))}
          </div>
        </section>
      );
    }
    if (data.itTools && data.itTools.trim()) {
      sideContent.push(
        <section key="it">
          <h3 className="uppercase tracking-[0.3em] font-black mb-4 opacity-20" style={{ fontSize: bs * 0.7 }}>Outils Informatiques</h3>
          <div className="flex flex-wrap gap-2">
            {data.itTools.split(',').filter(t => t.trim()).map((tool, i) => (
              <span key={i} className="font-black px-3 py-1 bg-stone-50 rounded shadow-sm text-stone-400 border border-stone-100" style={{ fontSize: bs * 0.8 }}>{tool.trim()}</span>
            ))}
          </div>
        </section>
      );
    }

    if (sideContent.length > 0) {
      secondaryBlocks.push(<div className="flex flex-col gap-10">{sideContent}</div>);
    }

    const pages: { slice: typeof exps; leftSection: React.ReactNode | null; isFullWidth: boolean }[] = [];
    pages.push({ 
      slice: exps.slice(0, EXP_P1), 
      leftSection: null, 
      isFullWidth: !hasP1Sidebar 
    });

    let cursor = EXP_P1;
    let secIdx = 0;
    while (cursor < exps.length || secIdx < secondaryBlocks.length) {
      const leftSec = secondaryBlocks[secIdx] || null;
      const hasSecondary = leftSec !== null;
      let sliceCount = hasSecondary ? EXP_PN_SIDE : EXP_PN_FULL;
      const isFull = !hasSecondary;
      const slice = cursor < exps.length ? exps.slice(cursor, cursor + sliceCount) : [];
      pages.push({ slice, leftSection: leftSec, isFullWidth: isFull });
      cursor += sliceCount;
      secIdx++;
      if (pages.length > 20) break;
    }

    const totalPages = pages.length;

    const ExpBlock = ({ slice, label, isFull }: { slice: typeof exps; label: string; isFull: boolean }) => (
      <section className={isFull ? "w-full" : ""}>
        <h3 className="uppercase tracking-[0.3em] font-black mb-8 opacity-20" style={{ fontSize: bs * 0.7 }}>{label}</h3>
        <div className="space-y-12">
          {slice.map((exp, i) => (
            <div key={i} className={`relative ${isFull ? "max-w-3xl mx-auto" : ""}`}>
              <div className="flex justify-between items-baseline mb-2">
                <h4 className="font-bold text-stone-800 leading-none" style={{ fontSize: bs * 1.25 }}>{exp.position}</h4>
                <span className="font-black text-stone-300 uppercase tracking-widest" style={{ fontSize: bs * 0.7 }}>{exp.period}</span>
              </div>
              <p className="font-black uppercase tracking-widest mb-4 opacity-40" style={{ color: c, fontSize: bs * 0.8 }}>{exp.company}</p>
              <p className="text-stone-500 leading-relaxed text-justify whitespace-pre-line" style={{ fontSize: bs * 0.9 }}>{exp.description}</p>
            </div>
          ))}
        </div>
      </section>
    );

    return (
      <div id="cv-content" ref={cvRef} className="shrink-0 flex flex-col items-center">
        {pages.map((page, pIdx) => {
          const pageNum = pIdx + 1;
          const isP1 = pageNum === 1;
          return (
            <div key={pageNum}
              className={`mx-auto bg-white shadow-2xl flex flex-col shrink-0 overflow-hidden font-sans text-stone-800 ${pageNum > 1 ? 'mt-8 print:mt-0 print:shadow-none' : 'print:shadow-none'}`}
              style={{ width: dims.width, height: dims.height, minHeight: dims.height, pageBreakBefore: pageNum > 1 ? 'always' : 'auto' }}>
              
              {isP1 ? (
                <header className="h-48 flex justify-between items-center px-16 border-b border-stone-100 bg-stone-50/20">
                  <div className="flex items-center gap-6">
                    {data.photo && (
                      <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-white shadow-lg shrink-0">
                        <img src={data.photo} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                    )}
                    <div>
                      <h1 className="font-light tracking-tighter mb-1" style={{ color: c, fontSize: bs * 3 }}>{data.firstName} {data.lastName}</h1>
                      <h2 className="font-medium tracking-tight opacity-40 uppercase" style={{ color: c, fontSize: bs * 1.5 }}>{data.jobTitle}</h2>
                    </div>
                  </div>
                  <div className="text-right font-black uppercase tracking-widest text-stone-400 space-y-1" style={{ fontSize: bs * 0.7 }}>
                    {data.email && <p className="flex items-center justify-end gap-2">{data.email} <Mail size={12} /></p>}
                    {data.phone && <p className="flex items-center justify-end gap-2">{data.phone} <Phone size={12} /></p>}
                    {data.location && <p className="flex items-center justify-end gap-2">{data.location} <MapPin size={12} /></p>}
                  </div>
                </header>
              ) : (
                <header className="h-20 flex items-center justify-center border-b border-stone-50 px-16">
                   <h2 className="font-black uppercase tracking-[0.3em] opacity-10" style={{ fontSize: bs * 0.7 }}>{data.firstName} {data.lastName} — PAGE {pageNum}</h2>
                </header>
              )}

              <div className="flex flex-1 overflow-hidden">
                {page.isFullWidth ? (
                  <div className="w-full px-16 py-12 overflow-hidden flex flex-col gap-10">
                    {isP1 && data.skills && data.skills.trim() && (
                      <section className="max-w-3xl mx-auto w-full">
                        <h3 className="uppercase tracking-[0.3em] font-black mb-4 opacity-20" style={{ fontSize: bs * 0.7 }}>Compétences</h3>
                        <div className="flex flex-wrap gap-2">
                            {data.skills.split(',').filter(s => s.trim()).map((skill, i) => (
                            <span key={i} className="font-bold border-b border-stone-200 py-1 text-stone-500 uppercase tracking-tighter" style={{ fontSize: bs * 0.75 }}>{skill.trim()}</span>
                            ))}
                        </div>
                      </section>
                    )}
                    {page.slice.length > 0 && <ExpBlock slice={page.slice} label={isP1 ? "EXPÉRIENCES" : `EXPÉRIENCES (${pageNum}/${totalPages})`} isFull={true} />}
                  </div>
                ) : (
                  <>
                    <div className="w-[40%] px-10 py-10 flex flex-col gap-10 border-r border-stone-50 overflow-hidden">
                      {isP1 ? (
                        <>
                          {data.summary && (
                            <section>
                              <h3 className="uppercase tracking-[0.3em] font-black mb-4 opacity-20" style={{ fontSize: bs * 0.7 }}>PRÉSENTATION</h3>
                              <p className="text-stone-500 leading-relaxed italic border-l-2 pl-4" style={{ borderColor: c, fontSize: bs * 0.9 }}>{data.summary}</p>
                            </section>
                          )}
                          {data.education && data.education.length > 0 && (
                            <section>
                              <h3 className="uppercase tracking-[0.3em] font-black mb-4 opacity-20" style={{ fontSize: bs * 0.7 }}>Parcours académique</h3>
                              <div className="space-y-6">
                                {data.education.filter(e => e.school || e.degree).map((edu, i) => (
                                  <div key={i} className="group">
                                    <p className="font-bold text-stone-700 leading-tight" style={{ fontSize: bs }}>{edu.degree}</p>
                                    <p className="text-stone-400 font-black uppercase mt-1" style={{ fontSize: bs * 0.65 }}>{edu.school} — {edu.year}</p>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}
                          {data.languages && data.languages.trim() && (
                            <section>
                              <h3 className="uppercase tracking-[0.3em] font-black mb-4 opacity-20" style={{ fontSize: bs * 0.7 }}>Langues</h3>
                              <div className="flex flex-wrap gap-2">
                                {data.languages.split(',').filter(l => l.trim()).map((lang, i) => (
                                  <span key={i} className="font-black uppercase bg-stone-50 px-2 py-1 rounded border border-stone-100 text-stone-500" style={{ fontSize: bs * 0.7 }}>{lang.trim()}</span>
                                ))}
                              </div>
                            </section>
                          )}
                        </>
                      ) : (
                        page.leftSection
                      )}
                    </div>
                    <div className="w-[60%] px-10 py-10 flex flex-col gap-10 overflow-hidden">
                      {page.slice.length > 0 && <ExpBlock slice={page.slice} label={isP1 ? "EXPÉRIENCES" : `EXPÉRIENCES (${pageNum}/${totalPages})`} isFull={false} />}
                    </div>
                  </>
                )}
              </div>

              <footer className="h-12 flex items-center justify-between px-16 bg-stone-50/50 text-stone-300 font-black tracking-widest uppercase mt-auto shrink-0" style={{ fontSize: bs * 0.6 }}>
                <span>{data.website || `CV — ${data.lastName.toUpperCase()}`}</span>
                <span>PAGE {pageNum} / {totalPages}</span>
              </footer>
            </div>
          );
        })}
      </div>
    );
  };

  const renderElegantStyle = () => {
    const dims = PAPER_DIMENSIONS[data.paperSize];
    const bs = data.fontSize;
    const c = data.primaryColor;

    const exps = data.experiences.filter(e => e.company || e.position);
    const hasP1Sidebar = !!(data.summary || (data.education && data.education.filter(e => e.school || e.degree).length > 0) || (data.languages && data.languages.trim()));

    const EXP_P1 = hasP1Sidebar ? 3 : 6;
    const EXP_PN_FULL = 6;
    const EXP_PN_SIDE = 4;

    const secondaryBlocks: React.ReactNode[] = [];
    const sideContent: React.ReactNode[] = [];

    if (data.skills && data.skills.trim()) {
      sideContent.push(
        <section key="skills">
          <h3 className="font-bold uppercase mb-4 pb-1 border-b-2" style={{ color: c, borderColor: `${c}20`, fontSize: bs * 1.2 }}>Compétences</h3>
          <div className="grid grid-cols-1 gap-3">
            {data.skills.split(',').filter(s => s.trim()).map((skill, i) => (
              <div key={i} className="flex items-center gap-3" style={{ fontSize: bs }}>
                <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: c }}>
                  <ArrowRight size={10} className="text-white" />
                </div>
                <span className="font-medium text-stone-700">{skill.trim()}</span>
              </div>
            ))}
          </div>
        </section>
      );
    }
    if ((data.softSkills && data.softSkills.trim()) || (data.interests && data.interests.trim())) {
      sideContent.push(
        <section key="atouts">
          <h3 className="font-bold uppercase mb-4 pb-1 border-b-2" style={{ color: c, borderColor: `${c}20`, fontSize: bs * 1.2 }}>Qualités & Intérêts</h3>
          <div className="flex flex-wrap gap-2">
            {data.softSkills && data.softSkills.split(',').filter(s => s.trim()).map((skill, i) => (
              <span key={`soft-${i}`} className="font-bold px-3 py-1.5 rounded-full bg-white border border-stone-200 shadow-sm text-stone-600" style={{ fontSize: bs * 0.7 }}>{skill.trim()}</span>
            ))}
            {data.interests && data.interests.split(',').filter(it => it.trim()).map((interest, i) => (
              <span key={`int-${i}`} className="font-medium px-3 py-1.5 rounded-full bg-stone-100/30 text-stone-500 italic" style={{ fontSize: bs * 0.7 }}>{interest.trim()}</span>
            ))}
          </div>
        </section>
      );
    }
    if (data.itTools && data.itTools.trim()) {
      sideContent.push(
        <section key="it">
          <h3 className="font-bold uppercase mb-4 pb-1 border-b-2" style={{ color: c, borderColor: `${c}20`, fontSize: bs * 1.2 }}>Outils Informatiques</h3>
          <div className="flex flex-wrap gap-2">
            {data.itTools.split(',').filter(t => t.trim()).map((tool, i) => (
              <span key={i} className="font-bold px-3 py-1.5 rounded-lg bg-stone-100/50 text-stone-600" style={{ fontSize: bs * 0.8 }}>{tool.trim()}</span>
            ))}
          </div>
        </section>
      );
    }

    if (sideContent.length > 0) {
      secondaryBlocks.push(<div className="flex flex-col gap-10">{sideContent}</div>);
    }

    const pages: { slice: typeof exps; leftSection: React.ReactNode | null; isFullWidth: boolean }[] = [];
    pages.push({ 
      slice: exps.slice(0, EXP_P1), 
      leftSection: null, 
      isFullWidth: !hasP1Sidebar 
    });

    let cursor = EXP_P1;
    let secIdx = 0;
    while (cursor < exps.length || secIdx < secondaryBlocks.length) {
      const leftSec = secondaryBlocks[secIdx] || null;
      const hasSecondary = leftSec !== null;
      let sliceCount = hasSecondary ? EXP_PN_SIDE : EXP_PN_FULL;
      const isFull = !hasSecondary;
      const slice = cursor < exps.length ? exps.slice(cursor, cursor + sliceCount) : [];
      pages.push({ slice, leftSection: leftSec, isFullWidth: isFull });
      cursor += sliceCount;
      secIdx++;
      if (pages.length > 20) break;
    }

    const totalPages = pages.length;

    const ExpBlock = ({ slice, label, isFull }: { slice: typeof exps; label: string; isFull: boolean }) => (
      <section className={isFull ? "w-full" : ""}>
        <h3 className="font-bold uppercase mb-6 pb-1 border-b-2" style={{ color: c, borderColor: `${c}20`, fontSize: bs * 1.2 }}>{label}</h3>
        <div className="space-y-8">
          {slice.map((exp, i) => (
            <div key={i} className={`relative pl-4 border-l-2 ${isFull ? "max-w-3xl mx-auto" : ""}`} style={{ borderColor: `${c}20` }}>
              <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 border-white shadow-sm" style={{ backgroundColor: c }}></div>
              <div className="flex justify-between items-start mb-1">
                <h4 className="font-bold" style={{ color: c, fontSize: bs * 1.1 }}>{exp.position}</h4>
                <span className="font-bold px-2 py-1 rounded bg-white shadow-sm border border-stone-100" style={{ fontSize: bs * 0.75 }}>{exp.period}</span>
              </div>
              <p className="font-semibold text-stone-500 mb-2" style={{ fontSize: bs * 0.9 }}>{exp.company}</p>
              <p className="text-stone-600 leading-relaxed whitespace-pre-line" style={{ fontSize: bs * 0.8 }}>{exp.description}</p>
            </div>
          ))}
        </div>
      </section>
    );

    return (
      <div id="cv-content" ref={cvRef} className="shrink-0 flex flex-col items-center">
        {pages.map((page, pIdx) => {
          const pageNum = pIdx + 1;
          const isP1 = pageNum === 1;
          return (
            <div key={pageNum}
              className={`mx-auto bg-white shadow-2xl flex flex-col shrink-0 overflow-hidden font-sans text-stone-800 ${pageNum > 1 ? 'mt-8 print:mt-0 print:shadow-none' : 'print:shadow-none'}`}
              style={{ width: dims.width, height: dims.height, minHeight: dims.height, pageBreakBefore: pageNum > 1 ? 'always' : 'auto' }}>
              
              {isP1 ? (
                <header className="relative h-48 flex items-center px-12 shadow-md shrink-0 bg-white border-b-4 overflow-hidden" style={{ borderColor: c }}>
                  <div className="absolute inset-0 z-0 opacity-10" style={{ 
                    background: `radial-gradient(circle at 20% 50%, ${c} 0%, transparent 50%), radial-gradient(circle at 80% 20%, ${c} 0%, transparent 30%)` 
                  }}></div>
                  <div className="absolute top-0 right-0 w-64 h-64 rounded-full -mr-20 -mt-20 opacity-5" style={{ backgroundColor: c }}></div>
                  
                  <div className="relative z-10 flex items-center gap-8 w-full">
                    <div className="w-36 h-36 rounded-full border-4 border-white shadow-xl overflow-hidden bg-stone-100 shrink-0">
                      {data.photo ? (
                        <img src={data.photo} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center" style={{ color: c }}><User size={56} /></div>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <h1 className="font-extrabold uppercase tracking-tight" style={{ color: c, fontSize: bs * 2.5 }}>{data.firstName} {data.lastName}</h1>
                      <h2 className="font-medium opacity-80" style={{ color: c, fontSize: bs * 1.5 }}>{data.jobTitle}</h2>
                      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 font-medium opacity-90" style={{ color: c, fontSize: bs * 0.8 }}>
                        {data.phone && <span className="flex items-center gap-2"><Phone size={14} /> {data.phone}</span>}
                        {data.email && <span className="flex items-center gap-2"><Mail size={14} /> {data.email}</span>}
                        {data.location && <span className="flex items-center gap-2"><MapPin size={14} /> {data.location}</span>}
                      </div>
                    </div>
                  </div>
                </header>
              ) : (
                <header className="h-20 flex items-center justify-center border-b shadow-sm px-16 bg-white shrink-0">
                   <h2 className="font-bold uppercase tracking-widest opacity-20" style={{ color: c, fontSize: bs * 0.8 }}>{data.firstName} {data.lastName} — Page {pageNum}</h2>
                </header>
              )}

              <div className="flex flex-1 overflow-hidden">
                {page.isFullWidth ? (
                  <div className="w-full px-16 py-12 overflow-hidden flex flex-col gap-10">
                    {isP1 && data.skills && data.skills.trim() && (
                      <section className="max-w-3xl mx-auto w-full">
                        <h3 className="font-bold uppercase mb-6 pb-1 border-b-2" style={{ color: c, borderColor: `${c}20`, fontSize: bs * 1.2 }}>Compétences</h3>
                        <div className="grid grid-cols-2 gap-x-12 gap-y-3">
                           {data.skills.split(',').filter(s => s.trim()).map((skill, i) => (
                             <div key={i} className="flex items-center gap-3" style={{ fontSize: bs }}>
                               <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: c }}>
                                 <ArrowRight size={10} className="text-white" />
                               </div>
                               <span className="font-medium text-stone-700">{skill.trim()}</span>
                             </div>
                           ))}
                        </div>
                      </section>
                    )}
                    {page.slice.length > 0 && <ExpBlock slice={page.slice} label={isP1 ? "Expériences" : `Expériences (${pageNum}/${totalPages})`} isFull={true} />}
                  </div>
                ) : (
                  <>
                    <div className="w-[40%] px-10 py-10 flex flex-col gap-10 border-r border-stone-100 overflow-hidden">
                      {isP1 ? (
                        <>
                          {data.summary && (
                            <section>
                              <h3 className="font-bold uppercase mb-4 pb-1 border-b-2" style={{ color: c, borderColor: `${c}20`, fontSize: bs * 1.2 }}>PRÉSENTATION</h3>
                              <p className="leading-relaxed text-stone-600 italic" style={{ fontSize: bs }}>{data.summary}</p>
                            </section>
                          )}
                          {data.education && data.education.length > 0 && (
                            <section>
                              <h3 className="font-bold uppercase mb-4 pb-1 border-b-2" style={{ color: c, borderColor: `${c}20`, fontSize: bs * 1.2 }}>Formation</h3>
                              <div className="space-y-4">
                                {data.education.filter(e => e.school || e.degree).map((edu, i) => (
                                  <div key={i} className="relative pl-6">
                                    <div className="absolute left-0 top-1.5 w-2 h-2 rounded-full" style={{ backgroundColor: c }}></div>
                                    <p className="font-bold" style={{ color: c, fontSize: bs }}>{edu.degree}</p>
                                    <p className="font-semibold text-stone-500" style={{ fontSize: bs * 0.8 }}>{edu.school}</p>
                                    <p className="font-medium opacity-60" style={{ fontSize: bs * 0.7 }}>{edu.year}</p>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}
                          {data.languages && data.languages.trim() && (
                            <section>
                              <h3 className="font-bold uppercase mb-4 pb-1 border-b-2" style={{ color: c, borderColor: `${c}20`, fontSize: bs * 1.2 }}>Langues</h3>
                              <div className="space-y-3">
                                {data.languages.split(',').filter(l => l.trim()).map((lang, i) => (
                                  <div key={i} className="flex flex-col gap-1">
                                    <div className="flex justify-between font-bold" style={{ fontSize: bs * 0.8 }}>
                                      <span>{lang.trim().split('-')[0] || lang.trim()}</span>
                                      <span className="opacity-60">{lang.trim().split('-')[1] || ''}</span>
                                    </div>
                                    <div className="h-1.5 w-full bg-stone-100 rounded-full overflow-hidden">
                                      <div className="h-full rounded-full" style={{ 
                                        backgroundColor: c, 
                                        width: lang.toLowerCase().includes('natif') || lang.toLowerCase().includes('expert') ? '100%' : 
                                               lang.toLowerCase().includes('courant') || lang.toLowerCase().includes('avancé') ? '80%' : 
                                               lang.toLowerCase().includes('intermédiaire') ? '60%' : '40%' 
                                      }}></div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}
                        </>
                      ) : (
                        page.leftSection
                      )}
                    </div>
                    <div className="w-[60%] px-10 py-10 flex flex-col gap-10 bg-stone-50/30 overflow-hidden">
                      {page.slice.length > 0 && <ExpBlock slice={page.slice} label={isP1 ? "Expériences" : `Expériences (${pageNum}/${totalPages})`} isFull={false} />}
                    </div>
                  </>
                )}
              </div>

              <footer className="h-12 flex items-center justify-center text-white font-bold tracking-widest uppercase mt-auto shrink-0" style={{ backgroundColor: c, fontSize: bs * 0.6 }}>
                {data.website || `CV PRESTIGE — ${data.lastName.toUpperCase()}`} — Page {pageNum} / {totalPages}
              </footer>
            </div>
          );
        })}
      </div>
    );
  };

  const renderCreativeStyle = () => {
    const dims = PAPER_DIMENSIONS[data.paperSize];
    const bs = data.fontSize;
    const c = data.primaryColor;

    const exps = data.experiences.filter(e => e.company || e.position);
    const hasP1Sidebar = !!(data.photo || data.summary || (data.education && data.education.filter(e => e.school || e.degree).length > 0) || (data.languages && data.languages.trim()));

    const EXP_P1 = hasP1Sidebar ? 3 : 6;
    const EXP_PN_FULL = 6;
    const EXP_PN_SIDE = 4;

    const secondaryBlocks: React.ReactNode[] = [];
    const sideContent: React.ReactNode[] = [];

    if (data.softSkills || data.interests) {
      sideContent.push(
        <section key="atouts">
          <h3 className="font-black uppercase tracking-[0.3em] mb-4 opacity-20" style={{ fontSize: bs * 0.7 }}>SOFT SKILLS & INTÉRÊTS</h3>
          <div className="flex flex-wrap gap-3">
            {data.softSkills && data.softSkills.split(',').filter(s => s.trim()).map((skill, i) => (
              <span key={`soft-${i}`} className="font-black uppercase tracking-widest px-4 py-2 bg-stone-100 text-stone-600 rounded shadow-inner" style={{ fontSize: bs * 0.7 }}>
                {skill.trim()}
              </span>
            ))}
            {data.interests && data.interests.split(',').filter(it => it.trim()).map((interest, i) => (
              <span key={`int-${i}`} className="font-medium text-stone-400" style={{ fontSize: bs * 0.7 }}>
                #{interest.trim()}
              </span>
            ))}
          </div>
        </section>
      );
    }
    if (data.itTools && data.itTools.trim()) {
      sideContent.push(
        <section key="it">
          <h3 className="font-black uppercase tracking-[0.3em] mb-6 opacity-20" style={{ fontSize: bs * 0.7 }}>OUTILS INFORMATIQUES</h3>
          <div className="flex flex-wrap gap-2">
            {data.itTools.split(',').filter(t => t.trim()).map((tool, i) => (
              <span key={i} className="font-bold px-3 py-1.5 rounded border-2" style={{ color: c, borderColor: c, fontSize: bs * 0.7 }}>
                {tool.trim()}
              </span>
            ))}
          </div>
        </section>
      );
    }

    if (sideContent.length > 0) {
      secondaryBlocks.push(<div className="flex flex-col gap-10">{sideContent}</div>);
    }

    const pages: { slice: typeof exps; leftSection: React.ReactNode | null; isFullWidth: boolean }[] = [];
    pages.push({ 
      slice: exps.slice(0, EXP_P1), 
      leftSection: null, 
      isFullWidth: !hasP1Sidebar 
    });

    let cursor = EXP_P1;
    let secIdx = 0;
    while (cursor < exps.length || secIdx < secondaryBlocks.length) {
      const leftSec = secondaryBlocks[secIdx] || null;
      const hasSecondary = leftSec !== null;
      let sliceCount = hasSecondary ? EXP_PN_SIDE : EXP_PN_FULL;
      const isFull = !hasSecondary;
      const slice = cursor < exps.length ? exps.slice(cursor, cursor + sliceCount) : [];
      pages.push({ slice, leftSection: leftSec, isFullWidth: isFull });
      cursor += sliceCount;
      secIdx++;
      if (pages.length > 20) break;
    }

    const totalPages = pages.length;

    const ExpBlock = ({ slice, label, isFull }: { slice: typeof exps; label: string; isFull: boolean }) => (
      <section className={isFull ? "w-full" : "space-y-8"}>
        <h3 className="font-black uppercase tracking-[0.3em] mb-6 opacity-20" style={{ fontSize: bs * 0.7 }}>{label}</h3>
        <div className="space-y-12">
          {slice.map((exp, i) => (
            <div key={i} className={`group ${isFull ? "max-w-3xl mx-auto" : ""}`}>
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-4">
                  <div className="w-2 h-2 rounded-full ring-4 ring-offset-2" style={{ backgroundColor: c, ringColor: `${c}20` }}></div>
                  <h4 className="font-black uppercase tracking-tight text-stone-800 group-hover:translate-x-1 transition-transform" style={{ fontSize: bs * 1.3 }}>{exp.position}</h4>
                </div>
                <span className="font-black px-3 py-1 rounded bg-stone-900 text-white italic" style={{ fontSize: bs * 0.7 }}>{exp.period}</span>
              </div>
              <p className="font-bold mb-4 ml-6 opacity-40 uppercase tracking-widest" style={{ fontSize: bs * 0.8 }}>{exp.company}</p>
              <p className="text-stone-600 leading-relaxed ml-6 whitespace-pre-line text-justify" style={{ fontSize: bs * 0.9 }}>{exp.description}</p>
            </div>
          ))}
        </div>
      </section>
    );

    return (
      <div id="cv-content" ref={cvRef} className="shrink-0 flex flex-col items-center">
        {pages.map((page, pIdx) => {
          const pageNum = pIdx + 1;
          const isP1 = pageNum === 1;
          return (
            <div key={pageNum}
              className={`mx-auto bg-white shadow-2xl flex flex-col shrink-0 overflow-hidden font-sans text-stone-800 ${pageNum > 1 ? 'mt-8 print:mt-0 print:shadow-none' : 'print:shadow-none'}`}
              style={{ width: dims.width, height: dims.height, minHeight: dims.height, pageBreakBefore: pageNum > 1 ? 'always' : 'auto' }}>
              
              {isP1 ? (
                <header className="relative h-48 flex items-center px-12 overflow-hidden shrink-0 shadow-lg">
                  <div className="absolute inset-0 z-0" style={{ backgroundColor: c }}>
                    <div className="absolute top-0 right-0 w-[60%] h-full bg-black/10 -skew-x-[25deg] origin-top"></div>
                    <div className="absolute bottom-0 left-0 w-full h-[30%] bg-gradient-to-t from-black/20 to-transparent"></div>
                  </div>
                  
                  <div className="relative z-10 flex items-center gap-10 w-full text-white">
                    <div className="w-36 h-36 rounded-2xl border-4 border-white shadow-2xl overflow-hidden bg-white shrink-0 rotate-3 transform hover:rotate-0 transition-transform">
                      {data.photo ? (
                        <img src={data.photo} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-stone-200 bg-stone-800"><User size={56} /></div>
                      )}
                    </div>
                    <div className="flex flex-col">
                      <h1 className="font-black uppercase tracking-tighter leading-none mb-1" style={{ fontSize: bs * 2.5 }}>
                        {data.firstName} <br />
                        <span className="text-transparent border-b-2 border-white inline-block pb-1" style={{ WebkitTextStroke: '1px white' }}>{data.lastName}</span>
                      </h1>
                      <h2 className="font-bold tracking-[0.2em] uppercase opacity-70" style={{ fontSize: bs * 1.2 }}>{data.jobTitle}</h2>
                      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 font-black uppercase tracking-widest opacity-90" style={{ fontSize: bs * 0.7 }}>
                        {data.phone && <span className="flex items-center gap-2"><Phone size={12} /> {data.phone}</span>}
                        {data.email && <span className="flex items-center gap-2"><Mail size={12} /> {data.email}</span>}
                        {data.location && <span className="flex items-center gap-2"><MapPin size={12} /> {data.location}</span>}
                      </div>
                    </div>
                  </div>
                </header>
              ) : (
                <header className="h-20 flex items-center justify-center px-12 shrink-0 border-b-2 bg-stone-50" style={{ borderColor: `${c}10` }}>
                   <h2 className="font-black uppercase tracking-[0.4em] opacity-10" style={{ fontSize: bs * 0.7 }}>{data.firstName} {data.lastName} — Page {pageNum}</h2>
                </header>
              )}

              <div className="flex flex-1 overflow-hidden">
                {page.isFullWidth ? (
                  <div className="w-full px-16 py-12 bg-[#F8F9FA]/50 overflow-hidden flex flex-col gap-10">
                    {isP1 && data.skills && data.skills.trim() && (
                      <section className="max-w-3xl mx-auto w-full">
                        <h3 className="font-black uppercase tracking-[0.3em] mb-8 opacity-20 text-center" style={{ fontSize: bs * 0.7 }}>NOS COMPÉTENCES CLÉS</h3>
                        <div className="grid grid-cols-2 gap-4">
                          {data.skills.split(',').filter(s => s.trim()).map((skill, i) => (
                            <div key={i} className="p-4 bg-stone-50 border-2 rounded-xl text-center font-black uppercase tracking-widest text-stone-600" style={{ borderColor: `${c}20`, fontSize: bs * 0.8 }}>
                              {skill.trim()}
                            </div>
                          ))}
                        </div>
                      </section>
                    )}
                    {page.slice.length > 0 && <ExpBlock slice={page.slice} label={isP1 ? "PARCOURS" : `PARCOURS (${pageNum}/${totalPages})`} isFull={true} />}
                  </div>
                ) : (
                  <>
                    <div className="w-[40%] px-10 py-10 flex flex-col gap-10 border-r-2 border-stone-50 overflow-hidden">
                      {isP1 ? (
                        <>
                          {data.summary && (
                            <section className="relative">
                              <div className="absolute -left-6 top-0 w-1 h-full bg-stone-100 rounded-full"></div>
                              <h3 className="font-black uppercase tracking-[0.3em] mb-4 opacity-20" style={{ fontSize: bs * 0.7 }}>PRÉSENTATION</h3>
                              <p className="text-stone-700 leading-relaxed font-bold text-base italic" style={{ fontSize: bs }}>{data.summary}</p>
                            </section>
                          )}
                          {data.education && data.education.length > 0 && (
                            <section>
                              <h3 className="font-black uppercase tracking-[0.3em] mb-4 opacity-20" style={{ fontSize: bs * 0.7 }}>FORMATION</h3>
                              <div className="space-y-6">
                                {data.education.filter(e => e.school || e.degree).map((edu, i) => (
                                  <div key={i} className="flex flex-col gap-1 italic border-l-2 pl-4" style={{ borderColor: `${c}20` }}>
                                    <p className="font-black opacity-30 uppercase" style={{ fontSize: bs * 0.7 }}>{edu.year}</p>
                                    <p className="font-bold text-stone-800 leading-tight" style={{ fontSize: bs * 0.8 }}>{edu.degree}</p>
                                    <p className="uppercase font-bold opacity-50" style={{ fontSize: bs * 0.7 }}>{edu.school}</p>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}
                          {data.languages && data.languages.trim() && (
                            <section>
                              <h3 className="font-black uppercase tracking-[0.3em] mb-4 opacity-20" style={{ fontSize: bs * 0.7 }}>LANGUES</h3>
                              <div className="space-y-2">
                                {data.languages.split(',').filter(l => l.trim()).map((lang, i) => (
                                  <div key={i} className="flex flex-col gap-1">
                                    <p className="font-black uppercase text-stone-700" style={{ fontSize: bs * 0.7 }}>{lang.trim()}</p>
                                    <div className="h-0.5 w-full bg-stone-100">
                                      <div className="h-full bg-stone-900" style={{ width: `${80 - (i*10)}%` }}></div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}
                        </>
                      ) : (
                        page.leftSection
                      )}
                    </div>
                    <div className="w-[60%] px-10 py-10 flex flex-col gap-10 overflow-hidden bg-[#F8F9FA]/50">
                      {isP1 && data.skills && data.skills.trim() && (
                        <section>
                          <h3 className="font-black uppercase tracking-[0.3em] mb-6 opacity-20" style={{ fontSize: bs * 0.7 }}>EXPERTISES</h3>
                          <div className="flex flex-wrap gap-2">
                            {data.skills.split(',').filter(s => s.trim()).map((skill, i) => (
                              <span key={i} className="font-black uppercase tracking-wider px-3 py-1.5 rounded-lg bg-stone-900 text-white transform hover:scale-105 transition-transform cursor-default" style={{ fontSize: bs * 0.7 }}>
                                {skill.trim()}
                              </span>
                            ))}
                          </div>
                        </section>
                      )}
                      {page.slice.length > 0 && <ExpBlock slice={page.slice} label={isP1 ? "PARCOURS PROFESSIONNEL" : `PARCOURS (${pageNum}/${totalPages})`} isFull={false} />}
                    </div>
                  </>
                )}
              </div>

              <footer className="h-12 flex items-center justify-center text-white font-black tracking-widest uppercase mt-auto shrink-0" style={{ backgroundColor: c, fontSize: bs * 0.6 }}>
                {data.website || `CV CRÉATIF — ${data.lastName.toUpperCase()}`} — Page {pageNum} / {totalPages}
              </footer>
            </div>
          );
        })}
      </div>
    );
  };

  const renderExecutiveStyle = () => {
    const dims = PAPER_DIMENSIONS[data.paperSize];
    const bs = data.fontSize;
    const c = data.primaryColor || '#1B3A5C';

    const exps = data.experiences.filter(e => e.company || e.position);
    const hasP1Sidebar = !!(data.photo || (data.email || data.phone || data.location) || (data.education && data.education.filter(e => e.school || e.degree).length > 0) || (data.languages && data.languages.trim()));

    const EXP_P1 = hasP1Sidebar ? 3 : 6;
    const EXP_PN_FULL = 6;
    const EXP_PN_SIDE = 4;

    const secondaryBlocks: React.ReactNode[] = [];
    const sideContent: React.ReactNode[] = [];

    if (data.skills && data.skills.trim()) {
      sideContent.push(
        <section key="skills">
          <h3 className="uppercase tracking-[0.2em] mb-6 text-stone-400 border-b pb-2" style={{ fontSize: bs * 0.7 }}>Expertises</h3>
          <div className="space-y-4">
            {data.skills.split(',').filter(s => s.trim()).map((skill, i) => (
              <div key={i} className="flex flex-col gap-2">
                <span className="font-black uppercase tracking-tighter text-stone-700" style={{ fontSize: bs * 0.8 }}>{skill.trim()}</span>
                <div className="h-1 w-full bg-white rounded-full overflow-hidden border border-stone-100">
                  <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${95 - (i * 10)}%`, backgroundColor: c }}></div>
                </div>
              </div>
            ))}
          </div>
        </section>
      );
    }
    if ((data.softSkills && data.softSkills.trim()) || (data.interests && data.interests.trim())) {
      sideContent.push(
        <section key="atouts">
          <h3 className="uppercase tracking-[0.2em] mb-6 text-stone-400 border-b pb-2" style={{ fontSize: bs * 0.7 }}>Atouts & Loisirs</h3>
          <div className="flex flex-wrap gap-2 text-stone-600 font-bold" style={{ fontSize: bs * 0.8 }}>
             {data.softSkills && data.softSkills.split(',').filter(s => s.trim()).map((skill, i) => (
               <span key={`soft-${i}`} className="px-3 py-1 bg-white border border-stone-100 rounded shadow-sm">{skill.trim()}</span>
             ))}
             {data.interests && data.interests.split(',').filter(it => it.trim()).map((interest, i) => (
               <span key={`int-${i}`} className="px-3 py-1 bg-stone-50 text-stone-400 italic">#{interest.trim()}</span>
             ))}
          </div>
        </section>
      );
    }
    if (data.itTools && data.itTools.trim()) {
      sideContent.push(
        <section key="it">
          <h3 className="uppercase tracking-[0.2em] mb-6 text-stone-400 border-b pb-2" style={{ fontSize: bs * 0.7 }}>Outils Informatiques</h3>
          <div className="flex flex-wrap gap-2">
            {data.itTools.split(',').filter(t => t.trim()).map((tool, i) => (
              <span key={i} className="font-bold px-3 py-1.5 border-2" style={{ color: c, borderColor: c, fontSize: bs * 0.8 }}>
                {tool.trim()}
              </span>
            ))}
          </div>
        </section>
      );
    }

    if (sideContent.length > 0) {
      secondaryBlocks.push(<div className="flex flex-col gap-10">{sideContent}</div>);
    }

    const pages: { slice: typeof exps; leftSection: React.ReactNode | null; isFullWidth: boolean }[] = [];
    pages.push({ 
      slice: exps.slice(0, EXP_P1), 
      leftSection: null, 
      isFullWidth: !hasP1Sidebar 
    });

    let cursor = EXP_P1;
    let secIdx = 0;
    while (cursor < exps.length || secIdx < secondaryBlocks.length) {
      const leftSec = secondaryBlocks[secIdx] || null;
      const hasSecondary = leftSec !== null;
      let sliceCount = hasSecondary ? EXP_PN_SIDE : EXP_PN_FULL;
      const isFull = !hasSecondary;
      const slice = cursor < exps.length ? exps.slice(cursor, cursor + sliceCount) : [];
      pages.push({ slice, leftSection: leftSec, isFullWidth: isFull });
      cursor += sliceCount;
      secIdx++;
      if (pages.length > 20) break;
    }

    const totalPages = pages.length;

    const ExpBlock = ({ slice, label, isFull }: { slice: typeof exps; label: string; isFull: boolean }) => (
      <section className={isFull ? "w-full" : ""}>
        <h3 className="uppercase tracking-[0.2em] mb-8 text-stone-400 border-b pb-2 flex items-center gap-3" style={{ fontSize: bs * 0.7 }}>
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c }}></span>
          {label}
        </h3>
        <div className="space-y-12">
          {slice.map((exp, i) => (
            <div key={i} className={isFull ? "max-w-3xl mx-auto" : ""}>
              <div className="flex justify-between items-baseline mb-3">
                <h4 className="font-black text-stone-900" style={{ fontSize: bs * 1.3 }}>{exp.position}</h4>
                <span className="font-bold text-stone-400 whitespace-nowrap" style={{ fontSize: bs * 0.8 }}>{exp.period}</span>
              </div>
              <p className="font-bold mb-4 uppercase tracking-[0.1em]" style={{ color: c, fontSize: bs }}>{exp.company}</p>
              <p className="text-stone-600 leading-[1.8] text-justify whitespace-pre-line border-l-2 pl-8 border-stone-100" style={{ fontSize: bs * 0.9 }}>{exp.description}</p>
            </div>
          ))}
        </div>
      </section>
    );

    return (
      <div id="cv-content" ref={cvRef} className="shrink-0 flex flex-col items-center">
        {pages.map((page, pIdx) => {
          const pageNum = pIdx + 1;
          const isP1 = pageNum === 1;
          return (
            <div key={pageNum}
              className={`mx-auto bg-white shadow-2xl flex flex-col shrink-0 overflow-hidden font-serif text-stone-900 ${pageNum > 1 ? 'mt-8 print:mt-0 print:shadow-none' : 'print:shadow-none'}`}
              style={{ width: dims.width, height: dims.height, minHeight: dims.height, pageBreakBefore: pageNum > 1 ? 'always' : 'auto' }}>
              
              {isP1 ? (
                <header className="relative h-48 flex items-center px-16 overflow-hidden shrink-0 bg-stone-50/50 border-b-2 border-stone-100">
                  <div className="absolute top-0 left-0 right-0 h-4" style={{ backgroundColor: c }}></div>
                  <div className="relative z-10 flex justify-between items-center w-full">
                    <div className="max-w-[70%]">
                      <h1 className="font-black tracking-tight leading-none mb-3" style={{ fontSize: bs * 3 }}>
                        {data.firstName.toUpperCase()} <span style={{ color: c }}>{data.lastName.toUpperCase()}</span>
                      </h1>
                      <div className="h-1.5 w-24 mb-4 rounded-full" style={{ backgroundColor: c }}></div>
                      <h2 className="font-bold text-stone-600 tracking-wide uppercase opacity-70" style={{ fontSize: bs * 1.5 }}>{data.jobTitle}</h2>
                    </div>
                    <div className="w-36 h-36 rounded-full border-8 border-white shadow-xl overflow-hidden bg-white shrink-0">
                      {data.photo ? (
                        <img src={data.photo} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-stone-200 bg-stone-100"><User size={56} /></div>
                      )}
                    </div>
                  </div>
                </header>
              ) : (
                <header className="h-20 flex items-center justify-center border-b px-16 bg-stone-50/50 shrink-0">
                   <h2 className="font-black uppercase tracking-[0.3em] opacity-20" style={{ fontSize: bs * 0.8 }}>Executive Summary — Page {pageNum}</h2>
                </header>
              )}

              <div className="flex flex-1 overflow-hidden">
                {page.isFullWidth ? (
                  <div className="w-full px-16 py-12 bg-stone-50/50 overflow-hidden flex flex-col gap-10">
                    {isP1 && data.skills && data.skills.trim() && (
                      <section className="max-w-3xl mx-auto w-full">
                        <h3 className="uppercase tracking-[0.2em] mb-8 text-stone-400 border-b pb-2 flex items-center gap-3" style={{ fontSize: bs * 0.7 }}>
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c }}></span>
                          EXPERTISES & COMPÉTENCES
                        </h3>
                        <div className="grid grid-cols-2 gap-x-12 gap-y-6">
                           {data.skills.split(',').filter(s => s.trim()).map((skill, i) => (
                             <div key={i} className="flex flex-col gap-2">
                               <span className="font-black uppercase tracking-tighter text-stone-700" style={{ fontSize: bs * 0.8 }}>{skill.trim()}</span>
                               <div className="h-1 w-full bg-white rounded-full overflow-hidden border border-stone-100">
                                 <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${95 - (i * 5)}%`, backgroundColor: c }}></div>
                               </div>
                             </div>
                           ))}
                        </div>
                      </section>
                    )}
                    {isP1 && data.summary && (
                      <section className="max-w-3xl mx-auto w-full">
                        <h3 className="uppercase tracking-[0.2em] mb-4 text-stone-400 border-b pb-2 flex items-center gap-3" style={{ fontSize: bs * 0.7 }}>
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c }}></span>
                          PRÉSENTATION DÉCISIONNELLE
                        </h3>
                        <p className="text-stone-700 leading-relaxed font-medium italic text-justify" style={{ fontSize: bs * 1.1 }}>{data.summary}</p>
                      </section>
                    )}
                    {page.slice.length > 0 && <ExpBlock slice={page.slice} label={isP1 ? "PARCOURS PROFESSIONNEL" : `Parcours (${pageNum}/${totalPages})`} isFull={true} />}
                  </div>
                ) : (
                  <>
                    <div className="w-[40%] px-10 py-10 flex flex-col gap-10 border-r border-stone-100 overflow-hidden italic text-stone-500">
                      {isP1 ? (
                        <>
                          {(data.email || data.phone || data.location) && (
                            <section>
                              <h3 className="uppercase tracking-[0.2em] mb-6 text-stone-400 border-b pb-2" style={{ fontSize: bs * 0.7 }}>Informations</h3>
                              <div className="space-y-4 font-bold text-stone-600" style={{ fontSize: bs * 0.8 }}>
                                {data.email && <div className="flex items-start gap-4">
                                  <Mail size={16} style={{ color: c }} className="shrink-0 mt-0.5" />
                                  <span className="break-all">{data.email}</span>
                                </div>}
                                {data.phone && <div className="flex items-start gap-4">
                                  <Phone size={16} style={{ color: c }} className="shrink-0 mt-0.5" />
                                  <span>{data.phone}</span>
                                </div>}
                                {data.location && <div className="flex items-start gap-4">
                                  <MapPin size={16} style={{ color: c }} className="shrink-0 mt-0.5" />
                                  <span>{data.location}</span>
                                </div>}
                              </div>
                            </section>
                          )}
                          {data.education && data.education.length > 0 && (
                            <section>
                              <h3 className="uppercase tracking-[0.2em] mb-6 text-stone-400 border-b pb-2" style={{ fontSize: bs * 0.7 }}>Formation</h3>
                              <div className="space-y-6">
                                {data.education.filter(e => e.school || e.degree).map((edu, i) => (
                                  <div key={i} className="space-y-1 group">
                                    <p className="font-black text-stone-900 leading-tight" style={{ fontSize: bs * 0.9 }}>{edu.degree}</p>
                                    <p className="font-bold text-stone-400 uppercase" style={{ fontSize: bs * 0.7 }}>{edu.school}</p>
                                    <p className="font-black italic" style={{ color: c, fontSize: bs * 0.7 }}>{edu.year}</p>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}
                          {data.languages && data.languages.trim() && (
                            <section>
                              <h3 className="uppercase tracking-[0.2em] mb-6 text-stone-400 border-b pb-2" style={{ fontSize: bs * 0.7 }}>Langues</h3>
                              <div className="space-y-3">
                                {data.languages.split(',').filter(l => l.trim()).map((lang, i) => (
                                  <div key={i} className="flex justify-between items-center font-black uppercase text-stone-600" style={{ fontSize: bs * 0.7 }}>
                                    <span>{lang.trim()}</span>
                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: c }}></div>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}
                        </>
                      ) : (
                        page.leftSection
                      )}
                    </div>
                    <div className="w-[60%] px-10 py-10 flex flex-col gap-10 overflow-hidden bg-stone-50/50">
                      {isP1 && data.summary && (
                        <section>
                          <h3 className="uppercase tracking-[0.2em] mb-4 text-stone-400 border-b pb-2 flex items-center gap-3" style={{ fontSize: bs * 0.7 }}>
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c }}></span>
                            PRÉSENTATION
                          </h3>
                          <p className="text-stone-700 leading-relaxed font-medium italic text-justify" style={{ fontSize: bs * 1.1 }}>{data.summary}</p>
                        </section>
                      )}
                      {page.slice.length > 0 && <ExpBlock slice={page.slice} label={isP1 ? "Parcours de Carrière" : `Parcours (${pageNum}/${totalPages})`} isFull={false} />}
                    </div>
                  </>
                )}
              </div>

              <footer className="h-12 flex items-center justify-center border-t border-stone-100 text-stone-400 font-black tracking-[0.5em] uppercase mt-auto shrink-0" style={{ fontSize: bs * 0.6 }}>
                {data.website || `EXECUTIVE — ${data.lastName.toUpperCase()}`} — Page {pageNum} / {totalPages}
              </footer>
            </div>
          );
        })}
      </div>
    );
  };

  const renderTechnicalStyle = () => {
    const dims = PAPER_DIMENSIONS[data.paperSize];
    const bs = data.fontSize;
    const c = data.primaryColor;

    const exps = data.experiences.filter(e => e.company || e.position);
    const hasP1Sidebar = !!((data.email || data.phone || data.location || data.photo) || (data.skills && data.skills.trim()) || (data.languages && data.languages.trim()));

    const EXP_P1 = hasP1Sidebar ? 3 : 6;
    const EXP_PN_FULL = 6;
    const EXP_PN_SIDE = 4;

    const secondaryBlocks: React.ReactNode[] = [];
    const sideContent: React.ReactNode[] = [];

    if (data.itTools && data.itTools.trim()) {
      sideContent.push(
        <section key="it">
          <h3 className="text-xl font-black uppercase tracking-tighter mb-6 flex items-center gap-3">
             <div className="w-8 h-1" style={{ backgroundColor: c }}></div>
             Stack_Tools
          </h3>
          <div className="flex flex-wrap gap-2">
            {data.itTools.split(',').filter(t => t.trim()).map((tool, i) => (
              <span key={i} className="font-black px-4 py-2 bg-white text-slate-700 rounded-xl border-2 border-slate-100 hover:border-[#C9A84C] shadow-sm transition-all" style={{ fontSize: bs * 0.75 }}>
                {tool.trim()}
              </span>
            ))}
          </div>
        </section>
      );
    }
    if ((data.softSkills && data.softSkills.trim()) || (data.interests && data.interests.trim())) {
       sideContent.push(
         <section key="atouts">
           <h3 className="text-xl font-black uppercase tracking-tighter mb-6 flex items-center gap-3 text-slate-400">
              <div className="w-8 h-1 bg-slate-400"></div>
              Other_Nodes
           </h3>
           <div className="flex flex-wrap gap-3">
             {data.softSkills && data.softSkills.split(',').filter(s => s.trim()).map((skill, i) => (
               <span key={`soft-${i}`} className="font-bold underline decoration-slate-300 underline-offset-4" style={{ fontSize: bs * 0.8 }}>
                 {skill.trim()}
               </span>
             ))}
             {data.interests && data.interests.split(',').filter(it => it.trim()).map((interest, i) => (
               <span key={`int-${i}`} className="font-medium text-slate-400 italic" style={{ fontSize: bs * 0.8 }}>
                 {interest.trim()}
               </span>
             ))}
           </div>
         </section>
       );
    }

    if (sideContent.length > 0) {
      secondaryBlocks.push(<div className="flex flex-col gap-10">{sideContent}</div>);
    }

    const pages: { slice: typeof exps; leftSection: React.ReactNode | null; isFullWidth: boolean }[] = [];
    pages.push({ 
      slice: exps.slice(0, EXP_P1), 
      leftSection: null, 
      isFullWidth: !hasP1Sidebar 
    });

    let cursor = EXP_P1;
    let secIdx = 0;
    while (cursor < exps.length || secIdx < secondaryBlocks.length) {
      const leftSec = secondaryBlocks[secIdx] || null;
      const hasSecondary = leftSec !== null;
      let sliceCount = hasSecondary ? EXP_PN_SIDE : EXP_PN_FULL;
      const isFull = !hasSecondary;
      const slice = cursor < exps.length ? exps.slice(cursor, cursor + sliceCount) : [];
      pages.push({ slice, leftSection: leftSec, isFullWidth: isFull });
      cursor += sliceCount;
      secIdx++;
      if (pages.length > 20) break;
    }

    const totalPages = pages.length;

    const ExpBlock = ({ slice, label, isFull }: { slice: typeof exps; label: string; isFull: boolean }) => (
      <section className={isFull ? "w-full" : ""}>
        <h3 className="text-xl font-black uppercase tracking-tighter mb-8 flex items-center gap-3">
           <div className="w-8 h-1" style={{ backgroundColor: c }}></div>
           {label}
        </h3>
        <div className="space-y-8">
          {slice.map((exp, i) => (
            <div key={i} className={`relative pl-6 border-l-2 ${isFull ? "max-w-3xl mx-auto" : ""}`} style={{ borderColor: `${c}20` }}>
              <div className="absolute -left-[5px] top-2 w-2 h-2 rounded-full" style={{ backgroundColor: c }}></div>
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-black text-slate-800 leading-none" style={{ fontSize: bs * 1.2 }}>{exp.position}</h4>
                <span className="text-[10px] font-black bg-slate-100 px-2 py-1 rounded">{exp.period}</span>
              </div>
              <p className="font-bold text-[#C9A84C] uppercase text-[10px] tracking-widest mb-3">{exp.company}</p>
              <p className="text-slate-500 leading-relaxed whitespace-pre-line text-[11px] bg-slate-50/50 p-4 rounded-xl border border-slate-100 shadow-sm" style={{ fontSize: bs * 0.9 }}>{exp.description}</p>
            </div>
          ))}
        </div>
      </section>
    );

    return (
      <div id="cv-content" ref={cvRef} className="shrink-0 flex flex-col items-center">
        {pages.map((page, pIdx) => {
          const pageNum = pIdx + 1;
          const isP1 = pageNum === 1;
          return (
            <div key={pageNum}
              className={`mx-auto bg-white shadow-2xl flex flex-col shrink-0 overflow-hidden font-mono text-slate-900 ${pageNum > 1 ? 'mt-8 print:mt-0 print:shadow-none' : 'print:shadow-none'}`}
              style={{ width: dims.width, height: dims.height, minHeight: dims.height, pageBreakBefore: pageNum > 1 ? 'always' : 'auto' }}>
              
              <div className="flex flex-1 overflow-hidden">
                {page.isFullWidth ? (
                   <div className="w-full flex flex-col overflow-hidden">
                      <header className="h-20 bg-slate-900 flex items-center justify-between px-10 text-white shrink-0">
                         <h2 className="font-black uppercase tracking-widest opacity-40" style={{ fontSize: bs * 0.6 }}>SYSTEM_TERMINAL::PAGE_{pageNum}</h2>
                         <span className="font-black" style={{ color: c }}>{data.firstName.toUpperCase()}_{data.lastName.toUpperCase()}</span>
                      </header>
                      <div className="flex-1 p-10 overflow-hidden bg-white flex flex-col gap-10">
                         {isP1 && (
                            <div className="grid grid-cols-2 gap-10 border-b border-slate-100 pb-10">
                                <div className="space-y-4">
                                    <div className="flex items-center gap-4">
                                        {data.photo && (
                                            <div className="w-16 h-16 rounded-xl border-2 border-slate-100 overflow-hidden shrink-0 shadow-sm">
                                                <img src={data.photo} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                            </div>
                                        )}
                                        <div>
                                            <h3 className="font-black text-slate-800 uppercase" style={{ fontSize: bs }}>{data.firstName} {data.lastName}</h3>
                                            <p className="font-bold text-[#C9A84C] tracking-[0.2em] uppercase" style={{ fontSize: bs * 0.8 }}>{data.jobTitle}</p>
                                        </div>
                                    </div>
                                    {data.summary && (
                                        <p className="text-[11px] text-slate-600 italic leading-relaxed border-l-2 pl-3" style={{ borderColor: c }}>{data.summary}</p>
                                    )}
                                    <div className="text-[11px] text-slate-400 space-y-1">
                                        {data.email && <p>root@mail: {data.email}</p>}
                                        {data.phone && <p>remote@call: {data.phone}</p>}
                                        {data.location && <p>geoset@loc: {data.location}</p>}
                                    </div>
                                </div>
                                {data.skills && data.skills.trim() && (
                                    <section className="space-y-4 font-mono">
                                        <h3 className="font-black uppercase tracking-[0.3em] text-slate-300 border-b border-slate-100 pb-2" style={{ fontSize: bs * 0.6 }}>Core_Skills</h3>
                                        <div className="grid grid-cols-1 gap-2">
                                            {data.skills.split(',').filter(s => s.trim()).slice(0, 4).map((skill, i) => (
                                            <div key={i} className="flex justify-between items-center bg-slate-50 px-3 py-1.5 rounded border border-slate-100" style={{ fontSize: bs * 0.6 }}>
                                                <span className="font-black text-slate-600">{skill.trim()}</span>
                                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: c }}></div>
                                            </div>
                                            ))}
                                        </div>
                                    </section>
                                )}
                            </div>
                         )}
                         {page.slice.length > 0 && <ExpBlock slice={page.slice} label={isP1 ? "Work_Experience_Log" : `Work_Experience (${pageNum}/${totalPages})`} isFull={true} />}
                         {pIdx === totalPages - 1 && data.education && data.education.length > 0 && (
                            <section className="mt-auto">
                              <h3 className="text-xl font-black uppercase tracking-tighter mb-6 flex items-center gap-3">
                                 <div className="w-8 h-1" style={{ backgroundColor: c }}></div>
                                 Education_History
                              </h3>
                              <div className="grid grid-cols-2 gap-4">
                                {data.education.filter(e => e.school || e.degree).map((edu, i) => (
                                  <div key={i} className="flex flex-col gap-1 p-4 bg-white border border-slate-100 rounded-2xl shadow-sm">
                                    <p className="font-black text-slate-800 uppercase" style={{ fontSize: bs * 0.9 }}>{edu.degree}</p>
                                    <p className="font-bold text-slate-400 uppercase leading-none" style={{ fontSize: bs * 0.6 }}>{edu.school} — {edu.year}</p>
                                  </div>
                                ))}
                              </div>
                            </section>
                         )}
                      </div>
                   </div>
                ) : (
                  <>
                    <div className="w-[35%] bg-slate-900 text-white p-8 flex flex-col gap-8 overflow-hidden shrink-0">
                      {isP1 ? (
                        <>
                          <div className="flex flex-col items-center text-center">
                            <div className="w-40 h-40 rounded-2xl border-4 border-slate-700 overflow-hidden mb-6 bg-slate-800 shrink-0">
                              {data.photo ? (
                                <img src={data.photo} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-600"><User size={64} /></div>
                              )}
                            </div>
                            <h1 className="font-black uppercase tracking-tighter mb-1 leading-tight" style={{ fontSize: bs * 2.5 }}>{data.firstName} {data.lastName}</h1>
                            <p className="font-bold text-slate-400 uppercase tracking-widest border-t border-slate-800 pt-2 w-full" style={{ fontSize: bs * 0.7 }}>{data.jobTitle}</p>
                          </div>
                          {(data.email || data.phone || data.location || data.website) && (
                            <section className="space-y-4">
                              <h3 className="font-black uppercase tracking-[0.3em] text-[#C9A84C] border-b border-white/10 pb-2 flex items-center gap-2" style={{ fontSize: bs * 0.6 }}>
                                <Cpu size={12} /> Root@Contact
                              </h3>
                              <div className="space-y-3 opacity-80 break-words" style={{ fontSize: bs * 0.6 }}>
                                {data.email && <p className="flex items-start gap-2"><Mail size={12} className="shrink-0 mt-0.5" /> {data.email}</p>}
                                {data.phone && <p className="flex items-start gap-2"><Phone size={12} className="shrink-0 mt-0.5" /> {data.phone}</p>}
                                {data.location && <p className="flex items-start gap-2"><MapPin size={12} className="shrink-0 mt-0.5" /> {data.location}</p>}
                                {data.website && <p className="flex items-start gap-2"><Globe size={12} className="shrink-0 mt-0.5" /> {data.website}</p>}
                              </div>
                            </section>
                          )}
                          {data.skills && data.skills.trim() && (
                            <section className="space-y-4 font-mono">
                              <h3 className="font-black uppercase tracking-[0.3em] text-[#C9A84C] border-b border-white/10 pb-2" style={{ fontSize: bs * 0.6 }}>Core_Skills</h3>
                              <div className="space-y-3">
                                {data.skills.split(',').filter(s => s.trim()).map((skill, i) => (
                                  <div key={i} className="space-y-1.5">
                                    <div className="flex justify-between font-bold uppercase tracking-wider" style={{ fontSize: bs * 0.55 }}>
                                      <span>{skill.trim()}</span>
                                      <span className="text-[#C9A84C]">{95 - (i * 5)}%</span>
                                    </div>
                                    <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                                      <div className="h-full bg-gradient-to-r from-slate-700 to-[#C9A84C]" style={{ width: `${95 - (i * 5)}%` }}></div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}
                          {data.languages && data.languages.trim() && (
                            <section className="space-y-4">
                              <h3 className="font-black uppercase tracking-[0.3em] text-[#C9A84C] border-b border-white/10 pb-2" style={{ fontSize: bs * 0.6 }}>Languages</h3>
                              <div className="flex flex-wrap gap-2">
                                {data.languages.split(',').filter(l => l.trim()).map((lang, i) => (
                                  <span key={i} className="font-black uppercase bg-white/5 px-2 py-1 rounded border border-white/10" style={{ fontSize: bs * 0.55 }}>{lang.trim()}</span>
                                ))}
                              </div>
                            </section>
                          )}
                        </>
                      ) : (
                        <div className="py-10 space-y-10">
                           <h2 className="font-black uppercase tracking-widest text-[#C9A84C] border-b border-white/10 pb-2" style={{ fontSize: bs * 0.7 }}>Supplemental_Modules</h2>
                           {page.leftSection}
                        </div>
                      )}
                    </div>
                    <div className="w-[65%] p-10 flex flex-col gap-10 overflow-hidden bg-slate-50/30">
                      {isP1 ? (
                        <>
                          {data.summary && (
                            <section>
                              <div className="inline-block px-3 py-1 bg-slate-900 text-white font-black uppercase tracking-widest mb-4" style={{ fontSize: bs * 0.6 }}>
                                 System_Log: PRÉSENTATION
                              </div>
                              <p className="text-slate-600 leading-relaxed font-medium italic" style={{ fontSize: bs }}>{data.summary}</p>
                            </section>
                          )}
                          {page.slice.length > 0 && <ExpBlock slice={page.slice} label="Work_Experience" isFull={false} />}
                        </>
                      ) : (
                        <>
                          {page.slice.length > 0 && <ExpBlock slice={page.slice} label={`Work_Experience (${pageNum}/${totalPages})`} isFull={false} />}
                          {isP1 === false && pIdx === totalPages - 1 && data.education && data.education.length > 0 && (
                            <section>
                              <h3 className="text-xl font-black uppercase tracking-tighter mb-8 flex items-center gap-3">
                                 <div className="w-8 h-1" style={{ backgroundColor: c }}></div>
                                 Education_History
                              </h3>
                              <div className="grid grid-cols-1 gap-4">
                                {data.education.filter(e => e.school || e.degree).map((edu, i) => (
                                  <div key={i} className="flex flex-col gap-1 p-4 bg-white border border-slate-100 rounded-2xl shadow-sm">
                                    <div className="flex justify-between items-center">
                                      <span className="font-black text-slate-400" style={{ fontSize: bs * 0.6 }}>{edu.year}</span>
                                      <GraduationCap size={14} className="text-[#C9A84C]" />
                                    </div>
                                    <p className="font-black text-slate-800 uppercase" style={{ fontSize: bs }}>{edu.degree}</p>
                                    <p className="font-bold text-slate-400 uppercase" style={{ fontSize: bs * 0.6 }}>{edu.school}</p>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>

              <footer className="h-8 bg-slate-900 flex items-center justify-between px-8 text-white font-bold opacity-50 uppercase tracking-widest mt-auto shrink-0" style={{ fontSize: bs * 0.5 }}>
                 <span>{pageNum === totalPages ? "EOF::Document_End" : `Segment_${pageNum}_OK`}</span>
                 <span className="flex gap-4">
                    <span>{data.website || "SECURE_HOST"}</span>
                    <span>PG_{pageNum}/{totalPages}</span>
                 </span>
              </footer>
            </div>
          );
        })}
      </div>
    );
  };

  const renderCompactStyle = () => {
    const dims = PAPER_DIMENSIONS[data.paperSize];
    const bs = data.fontSize;
    const c = data.primaryColor;

    const exps = data.experiences.filter(e => e.company || e.position);
    const hasP1Sidebar = !!((data.skills && data.skills.trim()) || (data.itTools && data.itTools.trim()) || (data.education && data.education.filter(e => e.school || e.degree).length > 0));

    const EXP_P1 = hasP1Sidebar ? 5 : 8;
    const EXP_PN_FULL = 8;
    const EXP_PN_SIDE = 6;

    const secondaryBlocks: React.ReactNode[] = [];
    const sideContent: React.ReactNode[] = [];

    if (data.skills && data.skills.trim()) {
      sideContent.push(
        <section key="skills">
          <h3 className="font-black uppercase tracking-widest text-neutral-300 mb-4" style={{ fontSize: bs * 0.6 }}>Compétences</h3>
          <div className="flex flex-wrap gap-1.5">
            {data.skills.split(',').filter(s => s.trim()).map((skill, i) => (
              <span key={i} className="font-black uppercase px-2 py-1 bg-white border border-neutral-100 rounded shadow-sm text-neutral-500" style={{ fontSize: bs * 0.55 }}>{skill.trim()}</span>
            ))}
          </div>
        </section>
      );
    }
    if ((data.softSkills && data.softSkills.trim()) || (data.interests && data.interests.trim())) {
      sideContent.push(
        <section key="atouts">
          <h3 className="font-black uppercase tracking-widest text-neutral-300 mb-4" style={{ fontSize: bs * 0.6 }}>Atouts & Loisirs</h3>
          <div className="flex flex-wrap gap-1.5">
            {data.softSkills && data.softSkills.split(',').filter(s => s.trim()).map((skill, i) => (
              <span key={`soft-${i}`} className="px-2 py-1 bg-neutral-50 text-neutral-400 font-bold uppercase rounded border border-dashed border-neutral-200" style={{ fontSize: bs * 0.5 }}>{skill.trim()}</span>
            ))}
            {data.interests && data.interests.split(',').filter(it => it.trim()).map((interest, i) => (
              <span key={`int-${i}`} className="px-2 py-1 italic text-neutral-300" style={{ fontSize: bs * 0.5 }}>{interest.trim()}</span>
            ))}
          </div>
        </section>
      );
    }
    if (data.itTools && data.itTools.trim()) {
       sideContent.push(
         <section key="tools">
            <h3 className="font-black uppercase tracking-widest text-neutral-300 mb-4" style={{ fontSize: bs * 0.6 }}>Outils</h3>
            <div className="flex flex-wrap gap-1.5 text-neutral-500 font-black uppercase" style={{ fontSize: bs * 0.6 }}>
               {data.itTools.split(',').filter(t => t.trim()).map((tool, i) => (
                 <span key={i} className="border-b border-neutral-200">{tool.trim()}</span>
               ))}
            </div>
         </section>
       );
    }

    if (sideContent.length > 0) {
      secondaryBlocks.push(<div className="flex flex-col gap-8">{sideContent}</div>);
    }

    const pages: { slice: typeof exps; leftSection: React.ReactNode | null; isFullWidth: boolean }[] = [];
    pages.push({ 
      slice: exps.slice(0, EXP_P1), 
      leftSection: null, 
      isFullWidth: !hasP1Sidebar 
    });

    let cursor = EXP_P1;
    let secIdx = 0;
    while (cursor < exps.length || secIdx < secondaryBlocks.length) {
      const leftSec = secondaryBlocks[secIdx] || null;
      const hasSecondary = leftSec !== null;
      let sliceCount = hasSecondary ? EXP_PN_SIDE : EXP_PN_FULL;
      const isFull = !hasSecondary;
      const slice = cursor < exps.length ? exps.slice(cursor, cursor + sliceCount) : [];
      pages.push({ slice, leftSection: leftSec, isFullWidth: isFull });
      cursor += sliceCount;
      secIdx++;
      if (pages.length > 20) break;
    }

    const totalPages = pages.length;

    const ExpBlock = ({ slice, label, isFull }: { slice: typeof exps; label: string; isFull: boolean }) => (
      <section className={isFull ? "w-full" : "mb-0"}>
        <h3 className="font-black uppercase tracking-widest text-neutral-300 mb-6" style={{ fontSize: bs * 0.6 }}>{label}</h3>
        <div className="space-y-6">
          {slice.map((exp, i) => (
            <div key={i} className={`group ${isFull ? "max-w-3xl mx-auto" : ""}`}>
              <div className="flex justify-between items-start mb-0.5">
                <h4 className="font-black text-neutral-800 leading-tight" style={{ fontSize: bs }}>{exp.position}</h4>
                <span className="font-black bg-neutral-50 px-2 py-0.5 rounded text-neutral-400" style={{ fontSize: bs * 0.55 }}>{exp.period}</span>
              </div>
              <p className="font-black uppercase tracking-widest mb-2" style={{ color: c, fontSize: bs * 0.6 }}>{exp.company}</p>
              <p className="text-neutral-500 leading-relaxed text-justify whitespace-pre-line" style={{ fontSize: bs * 0.8 }}>{exp.description}</p>
            </div>
          ))}
        </div>
      </section>
    );

    return (
      <div id="cv-content" ref={cvRef} className="shrink-0 flex flex-col items-center">
        {pages.map((page, pIdx) => {
          const pageNum = pIdx + 1;
          const isP1 = pageNum === 1;
          return (
            <div key={pageNum}
              className={`mx-auto bg-white shadow-2xl flex flex-col shrink-0 overflow-hidden font-sans text-neutral-900 ${pageNum > 1 ? 'mt-8 print:mt-0 print:shadow-none' : 'print:shadow-none'}`}
              style={{ width: dims.width, height: dims.height, minHeight: dims.height, pageBreakBefore: pageNum > 1 ? 'always' : 'auto' }}>
              
              {isP1 && (
                <header className="p-8 flex justify-between items-center border-b-2 shrink-0" style={{ borderColor: c }}>
                  <div className="flex gap-6 items-center">
                    <div className="w-24 h-24 rounded-2xl overflow-hidden bg-neutral-100 shadow-lg border-2 border-white shrink-0">
                      {data.photo ? (
                        <img src={data.photo} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-neutral-300"><User size={40} /></div>
                      )}
                    </div>
                    <div>
                      <h1 className="font-black uppercase tracking-tighter leading-none" style={{ fontSize: bs * 2, color: c }}>{data.firstName} {data.lastName}</h1>
                      <h2 className="font-bold text-neutral-500 uppercase tracking-widest mt-1" style={{ fontSize: bs }}>{data.jobTitle}</h2>
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-black text-neutral-400 uppercase" style={{ fontSize: bs * 0.6 }}>
                        {data.email && <span className="flex items-center gap-1"><Mail size={10} /> {data.email}</span>}
                        {data.phone && <span className="flex items-center gap-1"><Phone size={10} /> {data.phone}</span>}
                        {data.location && <span className="flex items-center gap-1"><MapPin size={10} /> {data.location}</span>}
                      </div>
                    </div>
                  </div>
                  {data.website && (
                    <div className="text-right hidden sm:block font-black">
                      <span className="text-neutral-300 uppercase tracking-[0.2em] block mb-1" style={{ fontSize: bs * 0.6 }}>Portfolio_Digital</span>
                      <span className="px-4 py-2 border-2 rounded-xl" style={{ color: c, borderColor: `${c}20`, fontSize: bs * 0.75 }}>{data.website.replace('https://', '')}</span>
                    </div>
                  )}
                </header>
              )}

              <div className="flex flex-1 overflow-hidden">
                {page.isFullWidth ? (
                  <div className="w-full p-8 overflow-hidden bg-white flex flex-col gap-10">
                    {isP1 && data.summary && (
                      <section className="max-w-3xl mx-auto w-full">
                        <h3 className="font-black uppercase tracking-widest text-neutral-300 mb-2" style={{ fontSize: bs * 0.6 }}>PRÉSENTATION</h3>
                        <p className="text-neutral-600 leading-snug font-medium italic" style={{ fontSize: bs * 0.9 }}>{data.summary}</p>
                      </section>
                    )}

                    {isP1 && data.education && data.education.length > 0 && (
                      <section className="max-w-3xl mx-auto w-full">
                        <h3 className="font-black uppercase tracking-widest text-neutral-300 mb-4" style={{ fontSize: bs * 0.6 }}>FORMATION</h3>
                        <div className="grid grid-cols-2 gap-4">
                          {data.education.filter(e => e.school || e.degree).map((edu, i) => (
                            <div key={i}>
                              <p className="font-black text-neutral-800 uppercase leading-tight" style={{ fontSize: bs * 0.8 }}>{edu.degree}</p>
                              <p className="font-bold text-neutral-400 uppercase mt-0.5" style={{ fontSize: bs * 0.55 }}>{edu.school} {edu.year}</p>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {isP1 && data.itTools && data.itTools.trim() && (
                      <section className="max-w-3xl mx-auto w-full">
                        <h3 className="font-black uppercase tracking-widest text-neutral-300 mb-4" style={{ fontSize: bs * 0.6 }}>STACK TECHNIQUE</h3>
                        <div className="flex flex-wrap gap-x-6 gap-y-2">
                           {data.itTools.split(',').filter(t => t.trim()).map((tool, i) => (
                             <div key={i} className="flex items-center gap-2">
                               <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: c }}></div>
                               <span className="font-bold text-neutral-600 uppercase" style={{ fontSize: bs * 0.7 }}>{tool.trim()}</span>
                             </div>
                           ))}
                        </div>
                      </section>
                    )}

                    {isP1 && data.skills && data.skills.trim() && (
                      <section className="max-w-3xl mx-auto w-full">
                        <h3 className="font-black uppercase tracking-widest text-neutral-300 mb-4" style={{ fontSize: bs * 0.6 }}>COMPÉTENCES MAJEURES</h3>
                        <div className="grid grid-cols-2 gap-2">
                           {data.skills.split(',').filter(s => s.trim()).map((skill, i) => (
                             <div key={i} className="flex items-center gap-2 border-b border-neutral-100 pb-1">
                               <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: c }}></div>
                               <span className="font-black uppercase text-neutral-500" style={{ fontSize: bs * 0.6 }}>{skill.trim()}</span>
                             </div>
                           ))}
                        </div>
                      </section>
                    )}
                    {page.slice.length > 0 && <ExpBlock slice={page.slice} label={isP1 ? "PARCOURS" : `EXPÉRIENCES (${pageNum}/${totalPages})`} isFull={true} />}
                  </div>
                ) : (
                  <>
                    <div className="w-[65%] p-8 border-r overflow-hidden border-neutral-100">
                      {isP1 && data.summary && (
                        <section className="mb-8">
                          <h3 className="font-black uppercase tracking-widest text-neutral-300 mb-2" style={{ fontSize: bs * 0.6 }}>PRÉSENTATION</h3>
                          <p className="text-neutral-600 leading-snug font-medium italic" style={{ fontSize: bs * 0.9 }}>{data.summary}</p>
                        </section>
                      )}
                      {page.slice.length > 0 && <ExpBlock slice={page.slice} label={isP1 ? "Expériences" : `Expériences (${pageNum}/${totalPages})`} isFull={false} />}
                    </div>
                    <div className="w-[35%] p-8 bg-neutral-50/50 overflow-hidden flex flex-col gap-8">
                      {isP1 ? (
                        <>
                          {data.skills && data.skills.trim() && (
                            <section>
                              <h3 className="font-black uppercase tracking-widest text-neutral-300 mb-4" style={{ fontSize: bs * 0.6 }}>Compétences</h3>
                              <div className="flex flex-wrap gap-1.5">
                                {data.skills.split(',').filter(s => s.trim()).map((skill, i) => (
                                  <span key={i} className="font-black uppercase px-2 py-1 bg-white border border-neutral-100 rounded shadow-sm text-neutral-500" style={{ fontSize: bs * 0.55 }}>{skill.trim()}</span>
                                ))}
                              </div>
                            </section>
                          )}
                          {data.itTools && data.itTools.trim() && (
                             <section>
                               <h3 className="font-black uppercase tracking-widest text-neutral-300 mb-4" style={{ fontSize: bs * 0.6 }}>Stack Technique</h3>
                               <div className="grid grid-cols-1 gap-2">
                                 {data.itTools.split(',').filter(t => t.trim()).map((tool, i) => (
                                   <div key={i} className="flex items-center gap-2">
                                     <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: c }}></div>
                                     <span className="font-bold text-neutral-600 uppercase truncate" style={{ fontSize: bs * 0.55 }}>{tool.trim()}</span>
                                   </div>
                                 ))}
                               </div>
                             </section>
                           )}
                           {data.education && data.education.length > 0 && (
                            <section>
                              <h3 className="font-black uppercase tracking-widest text-neutral-300 mb-4" style={{ fontSize: bs * 0.6 }}>Formation</h3>
                              <div className="space-y-4">
                                {data.education.filter(e => e.school || e.degree).map((edu, i) => (
                                  <div key={i}>
                                    <p className="font-black text-neutral-800 uppercase leading-tight" style={{ fontSize: bs * 0.8 }}>{edu.degree}</p>
                                    <p className="font-bold text-neutral-400 uppercase mt-0.5" style={{ fontSize: bs * 0.55 }}>{edu.school} {edu.year}</p>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}
                        </>
                      ) : (
                        page.leftSection
                      )}
                    </div>
                  </>
                )}
              </div>
              <footer className="h-4 w-full shrink-0 flex items-center justify-end px-4 text-white font-black italic tracking-tighter" style={{ backgroundColor: c, fontSize: bs * 0.4 }}>
                Page {pageNum} / {totalPages}
              </footer>
            </div>
          );
        })}
      </div>
    );
  };

  if (!isStarted) {
    return <LandingPage />;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] flex flex-col items-center justify-center p-4 overflow-hidden relative selection:bg-[#C9A84C]/30">
        {/* 3D Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <motion.div 
            animate={{ 
              rotate: [0, 360],
              scale: [1, 1.2, 1],
            }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute -top-[20%] -left-[10%] w-[60%] h-[60%] bg-[#C9A84C]/5 rounded-full blur-[120px]"
          />
          <motion.div 
            animate={{ 
              rotate: [360, 0],
              scale: [1, 1.3, 1],
            }}
            transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
            className="absolute -bottom-[20%] -right-[10%] w-[60%] h-[60%] bg-[#1B3A5C]/10 rounded-full blur-[120px]"
          />
        </div>

        <div className="relative z-10 flex flex-col items-center gap-12 max-w-2xl w-full">
          {/* 3D Paper Animation */}
          <div className="perspective-1000">
            <motion.div
              initial={{ rotateY: -30, rotateX: 20, y: 50, opacity: 0 }}
              animate={{ 
                rotateY: [ -20, 20, -20],
                rotateX: [ 15, 25, 15],
                y: 0, 
                opacity: 1 
              }}
              transition={{ 
                y: { duration: 0.8, ease: "easeOut" },
                opacity: { duration: 0.8 },
                rotateY: { duration: 6, repeat: Infinity, ease: "easeInOut" },
                rotateX: { duration: 4, repeat: Infinity, ease: "easeInOut" }
              }}
              className="w-56 h-72 bg-white rounded-2xl shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] border border-white/20 relative overflow-hidden"
            >
              {/* Fake Content Lines */}
              <div className="p-8 space-y-5">
                <div className="w-2/3 h-4 bg-stone-100 rounded-lg"></div>
                <div className="w-full h-3 bg-stone-50 rounded-lg"></div>
                <div className="w-5/6 h-3 bg-stone-50 rounded-lg"></div>
                <div className="pt-6 space-y-3">
                  <div className="w-full h-3 bg-stone-50 rounded-lg"></div>
                  <div className="w-full h-3 bg-stone-50 rounded-lg"></div>
                  <div className="w-2/3 h-3 bg-stone-50 rounded-lg"></div>
                </div>
              </div>

              {/* Scanning Line */}
              <motion.div 
                animate={{ top: ['0%', '100%', '0%'] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
                className="absolute left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-[#C9A84C] to-transparent shadow-[0_0_20px_#C9A84C] z-20"
              />
              
              {/* Magic Sparkles */}
              <motion.div 
                animate={{ opacity: [0, 1, 0], scale: [0.5, 1.2, 0.5] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: 0.5 }}
                className="absolute top-1/4 right-6 text-[#C9A84C]"
              >
                <Sparkles size={28} />
              </motion.div>
            </motion.div>
          </div>

          <div className="text-center space-y-8">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="space-y-4"
            >
              <h2 className="text-4xl font-black text-white tracking-tighter uppercase italic leading-none">Architecture de votre futur</h2>
              <p className="text-stone-400 font-medium text-sm tracking-[0.3em] uppercase">Mise en page optimisée par IA</p>
            </motion.div>

            {/* Progress Bar Container */}
            <div className="w-72 h-2 bg-white/5 rounded-full overflow-hidden mx-auto border border-white/10 p-0.5">
              <motion.div 
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 3, ease: "easeInOut" }}
                className="h-full rounded-full bg-gradient-to-r from-[#1B3A5C] via-[#C9A84C] to-[#1B3A5C] shadow-[0_0_15px_#C9A84C]"
              />
            </div>

            <div className="flex flex-wrap justify-center gap-6 mt-10">
               {['Structure', 'Esthétique', 'Analyse', 'Finalisation'].map((text, i) => (
                 <motion.span 
                   key={text}
                   initial={{ opacity: 0, y: 10 }}
                   animate={{ opacity: 1, y: 0 }}
                   transition={{ delay: 1 + (i * 0.2) }}
                   className="text-[11px] font-black text-[#C9A84C] uppercase tracking-[0.2em] px-4 py-2 bg-[#C9A84C]/5 rounded-xl border border-[#C9A84C]/10"
                 >
                   {text}
                 </motion.span>
               ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isGenerated) {
    return (
      <div className="min-h-screen bg-stone-200 py-12 px-4 print:p-0 print:bg-white overflow-x-auto selection:bg-[#C9A84C]/30">
        <Toast />
        <EditPanel />
        <motion.div 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="max-w-5xl mx-auto mb-10 flex flex-col gap-6 no-print"
        >
          <div className="flex flex-wrap gap-4 justify-center relative">
            <button onClick={() => { setIsGenerated(false); setShowDownloadMenu(false); }} className="group flex items-center gap-2 px-6 py-3 bg-white text-stone-800 rounded-full shadow-lg hover:bg-stone-50 transition-all font-bold border border-stone-200 transform hover:scale-105 active:scale-95" aria-label="Retourner à l'édition du texte">
              <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" /> 
              Retour
            </button>
            <button 
              onClick={() => setIsEditMode(true)}
              className="flex items-center gap-3 px-6 py-3 bg-white text-[#C9A84C] rounded-full shadow-lg hover:bg-stone-50 transition-all font-black transform hover:scale-105 active:scale-95 border-2 border-[#C9A84C]"
              aria-label="Modifier manuellement les champs du CV"
            >
              <Plus size={20} />
              Modifier
            </button>
            <button 
              onClick={() => setShowDownloadMenu(!showDownloadMenu)} 
              className={`flex items-center gap-3 px-8 py-3 rounded-full shadow-lg transition-all font-black transform hover:scale-105 active:scale-95 border-2 ${showDownloadMenu ? 'bg-white text-[#1B3A5C] border-[#1B3A5C]' : 'bg-[#1B3A5C] text-white border-transparent'}`}
              aria-label="Menu de téléchargement"
            >
              <Download size={24} className={showDownloadMenu ? 'rotate-180 transition-transform' : 'transition-transform'} /> 
              Télécharger mon CV
            </button>

            <AnimatePresence>
              {showDownloadMenu && (
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.9 }}
                  className="absolute top-full mt-4 bg-white p-3 rounded-[2rem] shadow-2xl border border-stone-100 flex gap-2 z-50 no-print"
                >
                  <button onClick={() => { downloadPdf(); setShowDownloadMenu(false); }} className="flex items-center gap-3 px-6 py-4 bg-[#C9A84C] text-white rounded-2xl hover:opacity-90 transition-all font-bold group" aria-label="Télécharger en PDF">
                    <Printer size={20} className="group-hover:scale-110 transition-transform" />
                    <div className="flex flex-col items-start leading-tight">
                      <span className="text-sm">Format PDF</span>
                      <span className="text-[10px] opacity-70 underline decoration-dotted">Idéal pour l'impression</span>
                    </div>
                  </button>
                  <button onClick={() => { downloadPng(); setShowDownloadMenu(false); }} className="flex items-center gap-3 px-6 py-4 bg-[#065F46] text-white rounded-2xl hover:opacity-90 transition-all font-bold group" aria-label="Télécharger en PNG">
                    <ImageIcon size={20} className="group-hover:scale-110 transition-transform" />
                    <div className="flex flex-col items-start leading-tight">
                      <span className="text-sm">Format PNG</span>
                      <span className="text-[10px] opacity-70 underline decoration-dotted">Image Haute Qualité</span>
                    </div>
                  </button>
                  <button onClick={() => { downloadHTML(); setShowDownloadMenu(false); }} className="flex items-center gap-3 px-6 py-4 bg-[#1B3A5C] text-white rounded-2xl hover:opacity-90 transition-all font-bold group" aria-label="Télécharger en HTML">
                    <FileText size={20} className="group-hover:scale-110 transition-transform" />
                    <div className="flex flex-col items-start leading-tight">
                      <span className="text-sm">Format HTML</span>
                      <span className="text-[10px] opacity-70 underline decoration-dotted">Code source web</span>
                    </div>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="bg-white p-6 rounded-3xl shadow-xl border border-stone-200 flex flex-col lg:flex-row gap-8 items-center justify-center"
          >
            <div className="flex flex-col gap-3">
              <label className="text-xs font-black uppercase tracking-[0.2em] text-stone-400 flex items-center gap-2"><Layout size={14} /> Style du CV</label>
              <div className="flex flex-wrap gap-2 justify-center">
                {STYLES.map(style => (
                  <button
                    key={style.id}
                    onClick={() => setData(prev => ({ ...prev, style: style.id }))}
                    aria-label={`Appliquer le style ${style.name}`}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${data.style === style.id ? 'bg-[#1B3A5C] text-white shadow-md scale-105' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'}`}
                  >
                    <style.icon size={16} /> {style.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-12 w-px bg-stone-200 hidden lg:block"></div>
            <div className="flex flex-col gap-3">
              <label className="text-xs font-black uppercase tracking-[0.2em] text-stone-400 flex items-center gap-2"><Palette size={14} /> Couleur Principale</label>
              <div className="flex gap-3 justify-center">
                {COLORS.map(color => (
                  <button
                    key={color.value}
                    onClick={() => setData(prev => ({ ...prev, primaryColor: color.value }))}
                    aria-label={color.name}
                    className={`w-10 h-10 rounded-full border-4 transition-all transform hover:scale-110 shadow-sm ${data.primaryColor === color.value ? 'border-stone-800 scale-125 shadow-md font-bold' : 'border-white'}`}
                    style={{ backgroundColor: color.value }}
                  />
                ))}
                <div className="relative group">
                  <input 
                    type="color" 
                    value={data.primaryColor} 
                    onChange={e => setData(prev => ({ ...prev, primaryColor: e.target.value }))}
                    className="w-10 h-10 rounded-full border-4 border-white shadow-sm cursor-pointer overflow-hidden opacity-0 absolute inset-0 z-10"
                    aria-label="Choisir une couleur personnalisée"
                  />
                  <div 
                    className="w-10 h-10 rounded-full border-4 border-white shadow-sm flex items-center justify-center text-stone-400 bg-white"
                    style={{ backgroundColor: data.primaryColor }}
                  >
                    <Plus size={20} />
                  </div>
                </div>
              </div>
            </div>
            <div className="h-12 w-px bg-stone-200 hidden lg:block"></div>
            <div className="flex flex-col gap-3">
              <label className="text-xs font-black uppercase tracking-[0.2em] text-stone-400 flex items-center gap-2"><FileText size={14} /> Format Papier</label>
              <div className="flex gap-2 justify-center">
                {PAPER_SIZES.map(size => (
                  <button
                    key={size.id}
                    onClick={() => setData(prev => ({ ...prev, paperSize: size.id as any }))}
                    aria-label={`Changer le format en ${size.name}`}
                    className={`flex flex-col items-center px-4 py-2 rounded-xl text-xs font-bold transition-all ${data.paperSize === size.id ? 'bg-[#1B3A5C] text-white shadow-md scale-105' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'}`}
                  >
                    <span>{size.name}</span>
                    <span className="text-[10px] opacity-60">{size.desc}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="h-12 w-px bg-stone-200 hidden lg:block"></div>
            <div className="flex flex-col gap-3">
              <label className="text-xs font-black uppercase tracking-[0.2em] text-stone-400 flex items-center gap-2"><FontIcon size={14} /> Taille Texte</label>
              <div className="flex items-center gap-3 bg-stone-50 p-2 rounded-xl border border-stone-200">
                <button 
                  onClick={() => setData(prev => ({ ...prev, fontSize: Math.max(8, prev.fontSize - 1) }))}
                  className="p-2 hover:bg-white rounded-lg text-[#1B3A5C] transition-all"
                  aria-label="Diminuer la taille de la police"
                >
                  <Minus size={16} />
                </button>
                <span className="text-sm font-black text-[#1B3A5C] w-10 text-center">{data.fontSize}px</span>
                <button 
                  onClick={() => setData(prev => ({ ...prev, fontSize: Math.min(24, prev.fontSize + 1) }))}
                  className="p-2 hover:bg-white rounded-lg text-[#1B3A5C] transition-all"
                  aria-label="Augmenter la taille de la police"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
          </motion.div>
          
          <div className="text-center">
            {data.presentation && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-3xl mx-auto mb-6 p-6 bg-[#C9A84C]/5 border border-[#C9A84C]/20 rounded-3xl"
              >
                <div className="flex items-center justify-center gap-2 text-[#C9A84C] mb-2">
                  <Sparkles size={16} />
                  <span className="text-[10px] font-black uppercase tracking-[0.3em]">Conseil de l'Expert IA</span>
                </div>
                <p className="text-stone-600 text-sm italic font-medium leading-relaxed">
                  "{data.presentation}"
                </p>
              </motion.div>
            )}
            <p className="text-stone-500 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </span>
              Format {data.paperSize} {data.paperSize === 'A3' ? 'Supérieur' : 'Standard'} ({PAPER_DIMENSIONS[data.paperSize].width} x {PAPER_DIMENSIONS[data.paperSize].height}) optimisé pour l'impression
            </p>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="flex justify-center pb-20"
        >
          <div className="relative group">
            {/* Visual helper for the user */}
            <div className="absolute -top-6 left-0 right-0 text-center no-print">
              <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Aperçu Impression {data.paperSize}</span>
            </div>
            
            <AnimatePresence mode="wait">
              <motion.div
                key={`${data.style}-${data.paperSize}-${data.primaryColor}`}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                {data.style === 'modern' && renderModernStyle()}
                {data.style === 'elegant' && renderElegantStyle()}
                {data.style === 'classic' && renderClassicStyle()}
                {data.style === 'minimalist' && renderMinimalistStyle()}
                {data.style === 'creative' && renderCreativeStyle()}
                {data.style === 'executive' && renderExecutiveStyle()}
                {data.style === 'technical' && renderTechnicalStyle()}
                {data.style === 'compact' && renderCompactStyle()}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 py-12 px-4 sm:px-6 lg:px-8 selection:bg-[#C9A84C]/30">
      <div className="max-w-4xl mx-auto">
        <Toast />
        <motion.header 
          initial={{ y: -30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="relative text-center mb-16"
        >
          <button 
            onClick={() => setIsStarted(false)}
            className="absolute left-0 top-1/2 -translate-y-1/2 p-3 bg-white rounded-2xl shadow-sm hover:shadow-md transition-all text-stone-400 hover:text-[#1B3A5C]"
          >
            <ChevronLeft size={24} />
          </button>
          <motion.div 
            whileHover={{ scale: 1.1, rotate: 5 }}
            className="inline-flex items-center justify-center p-5 bg-[#C9A84C]/10 rounded-3xl mb-6 shadow-inner"
          >
            <Sparkles className="text-[#C9A84C]" size={40} />
          </motion.div>
          <h1 className="text-5xl font-black text-[#1B3A5C] mb-4 tracking-tighter uppercase italic">Magic CV AI</h1>
          <p className="text-stone-500 font-medium text-lg max-w-lg mx-auto leading-relaxed">
            Rédigez votre contenu ci-dessous, notre IA s'occupe de la mise en page <span className="text-[#C9A84C] font-bold">Templates Professionnels</span>.
          </p>
        </motion.header>

        <div className="flex flex-col gap-8 items-center relative">
          {/* Main Form Holder */}
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="w-full space-y-10"
          >
            <div className="bg-white shadow-2xl rounded-[3rem] overflow-hidden border border-stone-200">
              <div className="p-10 space-y-10">
                {/* Photo Upload Section */}
                <section className="group">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-[#C9A84C]/10 flex items-center justify-center text-[#C9A84C] shadow-inner">
                      <Camera size={24} />
                    </div>
                    <h2 className="text-xl font-black text-[#1B3A5C] uppercase tracking-tight">Image de profil</h2>
                  </div>
                  <div className="flex items-center gap-8 pl-2">
                    <motion.div 
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => fileInputRef.current?.click()} 
                      className="w-28 h-28 rounded-3xl border-2 border-dashed border-stone-200 flex items-center justify-center cursor-pointer hover:border-[#F2D184] hover:bg-[#F2D184]/5 transition-all overflow-hidden bg-stone-50 shadow-inner"
                      aria-label="Choisir une photo de profil"
                    >
                      {data.photo ? <img src={data.photo} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : <Camera size={32} className="text-stone-300" />}
                    </motion.div>
                    <input type="file" ref={fileInputRef} onChange={handlePhotoUpload} accept="image/png, image/jpeg" className="hidden" />
                    <div className="flex flex-col gap-1">
                      <p className="text-sm font-black text-stone-700">Mettre à jour l'image</p>
                      <p className="text-xs text-stone-400 font-medium">Recommandé : Format carré, éclairage naturel.</p>
                      <div className="mt-2 flex gap-2">
                         <span className="text-[10px] font-black uppercase tracking-widest text-[#C9A84C] bg-[#C9A84C]/10 px-2 py-0.5 rounded">HD Ready</span>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Customization Settings */}
                <section className="p-8 bg-stone-50/50 rounded-[2rem] border border-stone-100 space-y-8">
                  <div className="flex flex-col gap-4">
                    <label className="text-xs font-black uppercase tracking-[0.3em] text-stone-400 flex items-center gap-2">Design Template</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {STYLES.map(style => (
                        <button
                          key={style.id}
                          onClick={() => setData(prev => ({ ...prev, style: style.id }))}
                          className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs font-black transition-all border-2 ${data.style === style.id ? 'bg-[#1B3A5C] text-white border-[#1B3A5C] shadow-xl scale-105' : 'bg-white text-stone-500 border-stone-100 hover:border-[#1B3A5C]/20'}`}
                        >
                          <style.icon size={16} /> {style.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="flex flex-col gap-4">
                      <label className="text-xs font-black uppercase tracking-[0.3em] text-stone-400 flex items-center gap-2">Couleur Signature</label>
                      <div className="flex flex-wrap gap-3">
                        {COLORS.map(color => (
                          <button
                            key={color.value}
                            onClick={() => setData(prev => ({ ...prev, primaryColor: color.value }))}
                            aria-label={color.name}
                            className={`w-10 h-10 rounded-full border-4 transition-all transform hover:scale-110 shadow-sm ${data.primaryColor === color.value ? 'border-stone-800 scale-125 shadow-lg' : 'border-white'}`}
                            style={{ backgroundColor: color.value }}
                          />
                        ))}
                        <div className="relative group">
                          <input 
                            type="color" 
                            value={data.primaryColor} 
                            onChange={e => setData(prev => ({ ...prev, primaryColor: e.target.value }))}
                            className="w-10 h-10 rounded-full border-4 border-white shadow-sm cursor-pointer overflow-hidden opacity-0 absolute inset-0 z-10"
                            aria-label="Choisir une couleur personnalisée"
                          />
                          <div 
                            className="w-10 h-10 rounded-full border-4 border-white shadow-sm flex items-center justify-center text-white/50"
                            style={{ backgroundColor: data.primaryColor }}
                          >
                            <Plus size={20} />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-4">
                      <label className="text-xs font-black uppercase tracking-[0.3em] text-stone-400 flex items-center gap-2"><FontIcon size={14} /> Taille Typographique</label>
                      <div className="flex items-center gap-4 bg-white p-3 rounded-2xl border border-stone-100 shadow-sm">
                        <button 
                          onClick={() => setData(prev => ({ ...prev, fontSize: Math.max(8, prev.fontSize - 1) }))}
                          className="p-2 hover:bg-stone-50 rounded-xl text-[#1B3A5C] transition-colors"
                        >
                          <Minus size={20} />
                        </button>
                        <span className="text-lg font-black text-stone-800 min-w-[3.5rem] text-center tracking-tighter">{data.fontSize}px</span>
                        <button 
                          onClick={() => setData(prev => ({ ...prev, fontSize: Math.min(24, prev.fontSize + 1) }))}
                          className="p-2 hover:bg-stone-50 rounded-xl text-[#1B3A5C] transition-colors"
                        >
                          <Plus size={20} />
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Text Input Area */}
                <section className="group">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[#C9A84C]/10 flex items-center justify-center text-[#C9A84C] shadow-inner">
                        <FileText size={24} />
                      </div>
                      <h2 className="text-xl font-black text-[#1B3A5C] uppercase tracking-tight">Expériences & Parcours</h2>
                    </div>
                    <span className="text-[11px] font-black text-stone-400 uppercase tracking-[0.3em] bg-stone-50 px-3 py-1 rounded-full">{inputText.length} CARACTÈRES</span>
                  </div>
                  <textarea 
                    value={inputText} 
                    onChange={(e) => setInputText(e.target.value)} 
                    rows={12} 
                    required 
                    placeholder="Collez ici votre expérience, formation, compétences...&#10;&#10;Exemple :&#10;MARIE DURAND&#10;Graphic Designer Senior&#10;Expériences : Freelance chez Apple (2020-2024)..." 
                    className="w-full px-8 py-8 rounded-[2.5rem] border-2 border-stone-100 focus:border-[#C9A84C]/50 outline-none transition-all resize-none text-stone-700 font-medium text-lg leading-relaxed bg-stone-50/20 placeholder:text-stone-300 shadow-inner"
                  ></textarea>
                </section>
              </div>

              <div className="p-10 bg-stone-50 border-t border-stone-100">
                <motion.button 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleGenerate} 
                  disabled={isLoading || !inputText.trim()} 
                  className="w-full flex items-center justify-center gap-4 py-6 bg-[#1B3A5C] text-white text-2xl font-black rounded-3xl hover:bg-[#234A75] transition-all shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-tighter italic"
                >
                  {isLoading ? <Loader2 className="animate-spin" size={32} /> : <>Générer mon CV <ArrowRight size={28} /></>}
                </motion.button>
                <p className="text-center mt-6 text-[10px] text-stone-400 font-bold uppercase tracking-[0.3em]">
                   Mise en page automatique générée par Intelligence Artificielle
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

