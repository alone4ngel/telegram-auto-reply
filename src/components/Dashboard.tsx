'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageSquare, 
  Settings, 
  BarChart3, 
  Link as LinkIcon, 
  RefreshCw, 
  Image as ImageIcon, 
  Zap,
  Globe,
  Eye,
  Info,
  ShieldCheck,
  HelpCircle,
  MousePointerClick,
  Calendar,
  CalendarDays,
  CalendarRange,
  TrendingUp,
  AlertCircle,
  Upload,
  Loader2
} from 'lucide-react';

export function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState('stats');
  const [showHelp, setShowHelp] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const initDataRaw = typeof window !== 'undefined' ? window.Telegram?.WebApp?.initData : '';
      
      const response = await axios.post('/api/admin', 
        { action: 'get_all' },
        { headers: { 'x-telegram-init-data': initDataRaw || 'mock_data' } }
      );
      setData(response.data);
    } catch (e: any) {
      console.error('Fetch error:', e.message || e);
      if (!data) {
        setData({
          stats: { totalMessages: 0, activeNodes: 0, uptime: '100%' },
          channels: [],
          replies: [],
          content: { message_text: '', media_file_id: '', media_type: 'photo' },
          buttons: [
            { id: 1, button_text: 'Button 1', button_url: '' },
            { id: 2, button_text: 'Button 2', button_url: '' }
          ],
          buttonClickStats: []
        });
      }
    } finally {
      setLoading(false);
    }
  }, [data]);

  useEffect(() => {
    fetchData();
    if (typeof window !== 'undefined' && window.Telegram?.WebApp) {
      window.Telegram.WebApp.expand();
      window.Telegram.WebApp.ready();
      window.Telegram.WebApp.setHeaderColor('#000000');
    }
  }, []);

  const handleAction = async (action: string, payload: any) => {
    try {
      setSaving(true);
      const initDataRaw = typeof window !== 'undefined' ? window.Telegram?.WebApp?.initData : '';
      await axios.post('/api/admin', 
        { action, data: payload },
        { headers: { 'x-telegram-init-data': initDataRaw || 'mock_data' } }
      );
      toast.success('Сохранено');
      await fetchData(true);
    } catch (e: any) {
      toast.error('Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('file', file);

      const initDataRaw = typeof window !== 'undefined' ? window.Telegram?.WebApp?.initData : '';
      const response = await axios.post('/api/upload', formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          'x-telegram-init-data': initDataRaw || 'mock_data'
        }
      });

      if (response.data.success) {
        toast.success('Файл загружен');
        // Automatically update media file id with the new URL
        await handleAction('update_media', { 
          fileId: response.data.url, 
          type: file.type.includes('gif') ? 'animation' : 'photo' 
        });
      }
    } catch (e: any) {
      toast.error('Ошибка загрузки: ' + (e.response?.data?.error || e.message));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (loading && !data) {
    return (
      <div className="flex flex-col h-screen items-center justify-center space-y-6 bg-black text-white">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
          <Zap className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-blue-500" />
        </div>
        <p className="text-zinc-400 font-bold animate-pulse tracking-widest uppercase text-xs">Загрузка данных...</p>
      </div>
    );
  }

  const totalClicks = data?.buttonClickStats?.reduce((sum: number, btn: any) => sum + (btn.total || 0), 0) || 0;
  const dayClicks = data?.buttonClickStats?.reduce((sum: number, btn: any) => sum + (btn.day || 0), 0) || 0;
  const weekClicks = data?.buttonClickStats?.reduce((sum: number, btn: any) => sum + (btn.week || 0), 0) || 0;
  const monthClicks = data?.buttonClickStats?.reduce((sum: number, btn: any) => sum + (btn.month || 0), 0) || 0;

  return (
    <div className="min-h-screen bg-black text-zinc-100 p-4 pb-24 selection:bg-blue-500/30 font-sans">
      <header className="mb-8 flex justify-between items-start">
        <div>
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 mb-1"
          >
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
            <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em]">Music Core Dashboard</span>
          </motion.div>
          <h1 className="text-4xl font-black tracking-tighter italic">STATS<span className="text-blue-500">.</span>HUB</h1>
          <p className="text-[11px] text-zinc-400 mt-1 font-medium leading-tight">
            Реальное время и синхронизация
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            className="h-8 border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:bg-zinc-800 rounded-xl"
            onClick={() => setShowHelp(!showHelp)}
          >
            <HelpCircle className="w-4 h-4 mr-1.5 text-blue-400" />
            Guide
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-6 text-[9px] text-zinc-500 hover:text-white uppercase tracking-widest"
            onClick={() => fetchData()}
          >
            <RefreshCw className={`w-3 h-3 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Обновить
          </Button>
        </div>
      </header>

      <AnimatePresence>
        {showHelp && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden mb-6"
          >
            <Card className="bg-blue-950/20 border-blue-900/50 backdrop-blur-sm rounded-2xl">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-blue-300 flex items-center gap-2">
                  <Info className="w-4 h-4" /> Функционал
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-zinc-300 space-y-3 leading-relaxed">
                <p>● <span className="text-blue-400 font-bold underline decoration-blue-500/30">Статистика:</span> Показывает количество нажатий на кнопки в боте. Данные обновляются из БД в реальном времени.</p>
                <p>● <span className="text-blue-400 font-bold underline decoration-blue-500/30">Настройки:</span> Здесь вы можете изменить текст сообщения, которое бот отправляет в ответ на посты, а также прикрепить медиа (картинку или GIF) и настроить кнопки-ссылки.</p>
                <div className="text-[10px] text-zinc-500 pt-2 border-t border-blue-900/30 flex items-center gap-2 italic">
                  <AlertCircle className="w-3 h-3" /> Все изменения мгновенно вступают в силу в боте.
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <Tabs defaultValue="stats" onValueChange={setActiveTab} className="space-y-8">
        <TabsList className="flex bg-zinc-900/80 p-1.5 rounded-2xl border border-zinc-800 backdrop-blur-xl">
          <TabsTrigger value="stats" className="flex-1 rounded-xl data-[state=active]:bg-blue-600 data-[state=active]:text-white transition-all duration-300 font-bold text-xs py-3">
            <BarChart3 className="w-4 h-4 mr-2" /> Аналитика
          </TabsTrigger>
          <TabsTrigger value="content" className="flex-1 rounded-xl data-[state=active]:bg-blue-600 data-[state=active]:text-white transition-all duration-300 font-bold text-xs py-3">
            <Settings className="w-4 h-4 mr-2" /> Контент
          </TabsTrigger>
        </TabsList>

        <AnimatePresence mode="wait">
          <TabsContent value="stats" key="stats-tab">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid gap-6"
            >
              <div className="grid grid-cols-2 gap-4">
                <Card className="bg-zinc-900/40 border-zinc-800 relative overflow-hidden group hover:border-blue-500/30 transition-colors">
                  <CardHeader className="pb-1 pt-4 px-4">
                    <CardDescription className="text-[9px] uppercase font-black tracking-widest text-blue-400 flex items-center gap-1.5">
                      <Calendar className="w-3 h-3" /> СЕГОДНЯ
                    </CardDescription>
                    <CardTitle className="text-3xl font-black italic text-white group-hover:text-blue-400 transition-colors">{dayClicks}</CardTitle>
                  </CardHeader>
                  <CardContent className="pb-4 px-4">
                    <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-tighter">кликов по кнопкам</p>
                  </CardContent>
                </Card>

                <Card className="bg-zinc-900/40 border-zinc-800 relative overflow-hidden group hover:border-emerald-500/30 transition-colors">
                  <CardHeader className="pb-1 pt-4 px-4">
                    <CardDescription className="text-[9px] uppercase font-black tracking-widest text-emerald-400 flex items-center gap-1.5">
                      <CalendarDays className="w-3 h-3" /> НЕДЕЛЯ
                    </CardDescription>
                    <CardTitle className="text-3xl font-black italic text-white group-hover:text-emerald-400 transition-colors">{weekClicks}</CardTitle>
                  </CardHeader>
                  <CardContent className="pb-4 px-4">
                    <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-tighter">кликов по кнопкам</p>
                  </CardContent>
                </Card>

                <Card className="bg-zinc-900/40 border-zinc-800 relative overflow-hidden group hover:border-purple-500/30 transition-colors">
                  <CardHeader className="pb-1 pt-4 px-4">
                    <CardDescription className="text-[9px] uppercase font-black tracking-widest text-purple-400 flex items-center gap-1.5">
                      <CalendarRange className="w-3 h-3" /> МЕСЯЦ
                    </CardDescription>
                    <CardTitle className="text-3xl font-black italic text-white group-hover:text-purple-400 transition-colors">{monthClicks}</CardTitle>
                  </CardHeader>
                  <CardContent className="pb-4 px-4">
                    <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-tighter">кликов по кнопкам</p>
                  </CardContent>
                </Card>

                <Card className="bg-zinc-900/40 border-zinc-800 relative overflow-hidden group hover:border-amber-500/30 transition-colors">
                  <CardHeader className="pb-1 pt-4 px-4">
                    <CardDescription className="text-[9px] uppercase font-black tracking-widest text-amber-400 flex items-center gap-1.5">
                      <TrendingUp className="w-3 h-3" /> ВСЕГО
                    </CardDescription>
                    <CardTitle className="text-3xl font-black italic text-white group-hover:text-amber-400 transition-colors">{totalClicks}</CardTitle>
                  </CardHeader>
                  <CardContent className="pb-4 px-4">
                    <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-tighter">кликов за все время</p>
                  </CardContent>
                </Card>
              </div>

              <Card className="bg-zinc-900/20 border-zinc-800 backdrop-blur-xl rounded-2xl">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xs font-black uppercase tracking-widest flex items-center gap-2 text-white/80">
                    <MousePointerClick className="w-4 h-4 text-blue-500" /> Подробная статистика
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {data?.buttonClickStats?.map((btn: any) => (
                    <div key={btn.buttonId} className="bg-zinc-900/40 p-4 rounded-xl border border-white/5">
                      <div className="flex justify-between items-center mb-4">
                        <div className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                          <span className="text-sm font-black text-white">{btn.buttonText}</span>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-600 bg-black/50 px-2 py-0.5 rounded uppercase tracking-widest">ID: {btn.buttonId}</span>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        <div className="text-center">
                          <p className="text-base font-black text-blue-400">{btn.day}</p>
                          <p className="text-[8px] text-zinc-600 uppercase font-black">День</p>
                        </div>
                        <div className="text-center">
                          <p className="text-base font-black text-emerald-400">{btn.week}</p>
                          <p className="text-[8px] text-zinc-600 uppercase font-black">Нед.</p>
                        </div>
                        <div className="text-center">
                          <p className="text-base font-black text-purple-400">{btn.month}</p>
                          <p className="text-[8px] text-zinc-600 uppercase font-black">Мес.</p>
                        </div>
                        <div className="text-center">
                          <p className="text-base font-black text-amber-400">{btn.total}</p>
                          <p className="text-[8px] text-zinc-600 uppercase font-black">Все</p>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {(!data?.buttonClickStats || data?.buttonClickStats?.length === 0) && (
                    <div className="text-center py-10 opacity-30 italic text-zinc-400">
                      <MousePointerClick className="w-8 h-8 mx-auto mb-2" />
                      <p className="text-xs font-bold uppercase tracking-widest">Данные отсутствуют</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="bg-zinc-900/40 border-zinc-800">
                <CardHeader className="py-4">
                  <CardTitle className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2 text-zinc-400">
                    <Globe className="w-4 h-4 text-blue-500" /> Статус системы
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-3 gap-2 pb-6">
                  <div className="bg-black/40 p-3 rounded-xl border border-white/5 text-center">
                    <p className="text-emerald-400 font-black text-xs">LIVE</p>
                    <p className="text-[8px] text-zinc-500 uppercase font-bold tracking-tighter">Database</p>
                  </div>
                  <div className="bg-black/40 p-3 rounded-xl border border-white/5 text-center">
                    <p className="text-blue-400 font-black text-xs">{data?.channels?.length || 0}</p>
                    <p className="text-[8px] text-zinc-500 uppercase font-bold tracking-tighter">Nodes</p>
                  </div>
                  <div className="bg-black/40 p-3 rounded-xl border border-white/5 text-center">
                    <p className="text-white font-black text-xs">{data?.stats?.totalMessages || 0}</p>
                    <p className="text-[8px] text-zinc-500 uppercase font-bold tracking-tighter">Messages</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="content" key="config-tab">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="grid gap-6"
            >
              <Card className="bg-zinc-950 border-zinc-800 overflow-hidden shadow-2xl relative">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500/50 to-transparent" />
                <CardHeader className="pb-3 border-b border-zinc-900 bg-zinc-900/30">
                  <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400 flex items-center gap-2">
                    <Eye className="w-3.5 h-3.5 text-blue-500" /> ПРЕДПРОСМОТР СООБЩЕНИЯ
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="max-w-[280px] mx-auto bg-zinc-900/95 rounded-2xl overflow-hidden shadow-2xl border border-white/5">
                    {data?.content?.media_file_id ? (
                      <div className="aspect-video bg-zinc-800/50 flex flex-col items-center justify-center text-blue-400 text-[10px] font-black uppercase tracking-[0.2em] italic border-b border-white/5 overflow-hidden">
                        {data.content.media_file_id.startsWith('http') ? (
                          <img 
                            src={data.content.media_file_id} 
                            alt="Media" 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <>
                            <ImageIcon className="w-6 h-6 mb-2 opacity-50" />
                            Медиа файл (ID)
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="h-28 bg-gradient-to-br from-zinc-800 to-zinc-950 flex items-center justify-center opacity-20">
                        <ImageIcon className="w-10 h-10" />
                      </div>
                    )}
                    <div className="p-4 space-y-4">
                      <p className="text-[13px] text-zinc-200 leading-relaxed whitespace-pre-wrap font-medium">
                        {data?.content?.message_text || 'Текст не задан'}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {data?.buttons?.map((btn: any) => (
                          <div key={btn.id} className="bg-blue-600/20 border border-blue-500/30 text-[9px] font-black uppercase tracking-widest text-blue-400 py-2.5 rounded-xl text-center truncate px-2">
                            {btn.button_text || 'КНОПКА'}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-zinc-900/40 border-zinc-800 rounded-2xl">
                <CardHeader className="bg-zinc-900/60 rounded-t-2xl border-b border-zinc-800">
                  <CardTitle className="text-xs font-black uppercase tracking-widest flex items-center gap-2 text-white">
                    <MessageSquare className="w-4 h-4 text-blue-500" /> Настройка сообщения
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="space-y-3">
                    <div className="flex justify-between items-center px-1">
                      <Label className="text-[10px] uppercase text-zinc-500 font-black tracking-widest">Текст ответа</Label>
                      <span className="text-[8px] font-black text-blue-500 uppercase bg-blue-500/10 px-1.5 py-0.5 rounded">Markdown V2</span>
                    </div>
                    <Textarea 
                      key={data?.content?.message_text} 
                      defaultValue={data?.content?.message_text || ''}
                      placeholder="Введите текст сообщения..."
                      className="bg-black/60 border-zinc-800 min-h-[140px] rounded-2xl focus:border-blue-500/50 transition-all text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-800"
                      onBlur={(e) => handleAction('update_content', { text: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2 col-span-2">
                      <Label className="text-[10px] uppercase text-zinc-500 font-black tracking-widest ml-1">Медиа файл (URL или ID)</Label>
                      <div className="flex gap-2">
                        <Input 
                          key={data?.content?.media_file_id}
                          defaultValue={data?.content?.media_file_id || ''}
                          className="bg-black/60 border-zinc-800 text-xs font-mono text-white h-11 focus:border-blue-500/50 rounded-xl flex-1"
                          placeholder="Telegram ID или URL"
                          onBlur={(e) => handleAction('update_media', { fileId: e.target.value, type: data?.content?.media_type || 'photo' })}
                        />
                        <input 
                          type="file" 
                          ref={fileInputRef} 
                          onChange={handleFileUpload} 
                          className="hidden" 
                          accept="image/*,video/mp4,image/gif"
                        />
                        <Button 
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploading}
                          className="h-11 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-xl border border-zinc-700 transition-all flex items-center gap-2"
                        >
                          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                          <span className="text-[10px] font-black uppercase">Файл</span>
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-2 col-span-2">
                      <Label className="text-[10px] uppercase text-zinc-500 font-black tracking-widest ml-1">Тип медиа</Label>
                      <select 
                        className="w-full bg-black/60 border border-zinc-800 text-xs text-zinc-200 font-black rounded-xl h-11 px-4 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500/50 appearance-none shadow-inner cursor-pointer"
                        value={data?.content?.media_type || 'photo'}
                        onChange={(e) => handleAction('update_media', { fileId: data?.content?.media_file_id || '', type: e.target.value })}
                      >
                        <option value="photo">ИЗОБРАЖЕНИЕ</option>
                        <option value="animation">GIF / АНИМАЦИЯ</option>
                      </select>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-4">
                <Label className="text-[10px] uppercase text-zinc-500 font-black tracking-[0.3em] ml-2">Настройка кнопок</Label>
                {data?.buttons?.map((btn: any) => (
                  <Card key={btn.id} className="bg-zinc-900/40 border-zinc-800 rounded-2xl hover:border-blue-500/30 transition-all duration-300">
                    <CardContent className="p-5 space-y-4">
                      <div className="grid grid-cols-1 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-black text-zinc-600 ml-1 uppercase tracking-tighter">Название кнопки</Label>
                          <Input 
                            key={btn.button_text}
                            defaultValue={btn.button_text}
                            placeholder="ТЕКСТ КНОПКИ"
                            className="bg-black/60 border-zinc-800 h-11 text-xs font-black uppercase tracking-widest text-blue-400 focus:border-blue-500 rounded-xl"
                            onBlur={(e) => handleAction('update_button', { id: btn.id, text: e.target.value, url: btn.button_url })}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-black text-zinc-600 ml-1 uppercase tracking-tighter">URL Ссылка</Label>
                          <div className="relative">
                            <Input 
                              key={btn.button_url}
                              defaultValue={btn.button_url}
                              placeholder="https://t.me/..."
                              className="bg-black/60 border-zinc-800 h-11 text-xs font-mono pr-10 text-zinc-400 focus:border-blue-500 rounded-xl"
                              onBlur={(e) => handleAction('update_button', { id: btn.id, text: btn.button_text, url: e.target.value })}
                            />
                            <LinkIcon className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-700" />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </motion.div>
          </TabsContent>
        </AnimatePresence>
      </Tabs>

      {saving && (
        <motion.div 
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-8 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.2em] z-50 border border-blue-400/30 backdrop-blur-md"
        >
          <RefreshCw className="animate-spin w-4 h-4" /> Синхронизация...
        </motion.div>
      )}

      <footer className="fixed bottom-0 left-0 right-0 p-5 bg-gradient-to-t from-black via-black/90 to-transparent pointer-events-none">
        <div className="max-w-md mx-auto flex justify-center">
          <div className="bg-zinc-900/90 backdrop-blur-2xl border border-white/5 px-6 py-2.5 rounded-full pointer-events-auto shadow-2xl">
            <p className="text-[9px] text-zinc-500 font-black tracking-widest uppercase flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> 
              БД: <span className="text-emerald-500">REALTIME</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
