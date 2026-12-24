import { THEMES, isLightThemeMode, toDarkModeVariant, getDisplayThemes } from '../context/ThemeContext';
import { ODEE_THEMES } from './odeeThemes';

function localISO(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseTimeString(text) {
  const m12 = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (m12) {
    let h = parseInt(m12[1], 10);
    const min = m12[2] || '00';
    const mer = m12[3].toLowerCase();
    if (mer === 'pm' && h < 12) h += 12;
    if (mer === 'am' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${min}`;
  }
  const m24 = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (m24) {
    return `${String(parseInt(m24[1], 10)).padStart(2, '0')}:${m24[2]}`;
  }
  return '';
}

function findWorkspaceTheme(q) {
  const clean = q.toLowerCase();
  const aliasMap = {
    dark: 'dark',
    midnight: 'dark',
    night: 'dark',
    light: 'light',
    daylight: 'light',
    white: 'light',
    'sky mint': 'sky-mint',
    'sky mint dark': 'sky-mint-dark',
    'dark sky mint': 'sky-mint-dark',
    skymint: 'sky-mint',
    'peach bloom': 'peach-bloom',
    'peach bloom dark': 'peach-bloom-dark',
    'dark peach bloom': 'peach-bloom-dark',
    'peach dark': 'peach-bloom-dark',
    peach: 'peach-bloom',
    'cotton candy': 'cotton-candy',
    'cotton candy dark': 'cotton-candy-dark',
    'dark cotton candy': 'cotton-candy-dark',
    candy: 'cotton-candy',
    'sunny citrus': 'sunny-citrus',
    'sunny citrus dark': 'sunny-citrus-dark',
    'dark sunny citrus': 'sunny-citrus-dark',
    'citrus dark': 'sunny-citrus-dark',
    citrus: 'sunny-citrus',
    yellow: 'sunny-citrus',
    lemon: 'sunny-citrus',
    'matcha frost': 'matcha-frost',
    'matcha frost dark': 'matcha-frost-dark',
    'dark matcha frost': 'matcha-frost-dark',
    'matcha dark': 'matcha-frost-dark',
    matcha: 'matcha-frost',
    mint: 'matcha-frost',
    'pearl rose': 'pearl-rose',
    'pearl rose dark': 'pearl-rose-dark',
    'dark pearl rose': 'pearl-rose-dark',
    pearl: 'pearl-rose',
    'aurora ice': 'aurora-ice',
    'aurora ice dark': 'aurora-ice-dark',
    'dark aurora ice': 'aurora-ice-dark',
    ice: 'aurora-ice',
    'christmas dark': 'christmas-dark',
    'dark christmas': 'christmas-dark',
    'xmas dark': 'christmas-dark',
    christmas: 'christmas',
    xmas: 'christmas',
    snow: 'christmas',
    winter: 'christmas',
    'notebook light': 'notebook-light',
    notebook: 'notebook-light',
    paper: 'notebook-light',
    journal: 'notebook-light',
    'notebook dark': 'notebook-dark',
  };

  // Match longer phrases first (e.g. "notebook light" before "light")
  const sortedKeys = Object.keys(aliasMap).sort((a, b) => b.length - a.length);
  for (const key of sortedKeys) {
    if (clean.includes(key)) {
      const id = aliasMap[key];
      const themeObj = THEMES.find((t) => t.id === id);
      if (themeObj) return themeObj;
    }
  }
  return THEMES.find((t) => clean.includes(t.id.toLowerCase()) || clean.includes(t.name.toLowerCase())) || null;
}

function findOdeePalette(q) {
  const clean = q.toLowerCase();
  for (const pal of ODEE_THEMES) {
    if (clean.includes(pal.label.toLowerCase()) || clean.includes(pal.id.toLowerCase())) {
      return pal;
    }
  }
  return null;
}

/**
 * Apply structured tool calls returned by Gemini to live OneDesk contexts.
 */
async function applyOdeeActions(actions, ctx) {
  const {
    isAuthenticated,
    setTheme,
    updateSetting,
    addTask,
    addNote,
    addEvent,
    setTaskStatus,
    tasks = [],
    navigate,
    playChime,
  } = ctx;

  let actionMeta = null;
  let executedAny = false;

  for (const act of actions) {
    const name = act?.name;
    const args = act?.args || {};

    if (name === 'change_workspace_theme' && args.themeId && setTheme) {
      const found = THEMES.find((t) => t.id === args.themeId && !t.comingSoon);
      if (found) {
        setTheme(found.id);
        executedAny = true;
        if (isAuthenticated && !actionMeta) {
          actionMeta = { actionLabel: 'Browse Themes', actionPath: '/settings/appearance' };
        }
      }
    } else if (name === 'toggle_dark_mode' && setTheme) {
      const currentDark = !isLightThemeMode(ctx.theme || 'dark');
      const wantDark = typeof args.enabled === 'boolean' ? args.enabled : !currentDark;
      const nextId = toDarkModeVariant(ctx.theme || 'dark', wantDark);
      setTheme(nextId);
      executedAny = true;
      if (isAuthenticated && !actionMeta) {
        actionMeta = { actionLabel: 'Browse Themes', actionPath: '/settings/appearance' };
      }
    } else if (name === 'change_odee_look' && updateSetting) {
      if (args.odeeName && typeof args.odeeName === 'string') {
        const cleanName = args.odeeName.trim().slice(0, 18);
        if (cleanName) {
          updateSetting('odeeName', cleanName);
          executedAny = true;
        }
      }
      if (args.odeeTheme) {
        const pal = ODEE_THEMES.find((p) => p.id === args.odeeTheme);
        if (pal) {
          updateSetting('odeeTheme', pal.id);
          executedAny = true;
        }
      }
      if (isAuthenticated && !actionMeta) {
        actionMeta = { actionLabel: 'Odee Settings', actionPath: '/settings/odee' };
      }
    } else if (name === 'add_task' && isAuthenticated && addTask && args.title) {
      await addTask({
        title: String(args.title).trim(),
        priority: ['High', 'Medium', 'Low'].includes(args.priority) ? args.priority : 'Medium',
        dueDate: args.dueDate || localISO(),
        category: args.category || 'General',
        status: 'Todo',
        description: '',
      });
      executedAny = true;
      actionMeta = { actionLabel: 'Open Tasks', actionPath: '/tasks' };
    } else if (name === 'complete_task' && isAuthenticated && setTaskStatus && args.titleQuery) {
      const search = String(args.titleQuery).trim().toLowerCase();
      const pending = tasks.filter((t) => t.status !== 'Completed');
      const hit = pending.find((t) => t.title.toLowerCase().includes(search));
      if (hit) {
        await setTaskStatus(hit.id, 'Completed');
        executedAny = true;
        actionMeta = { actionLabel: 'View Tasks', actionPath: '/tasks' };
      }
    } else if (name === 'add_note' && isAuthenticated && addNote && (args.title || args.description)) {
      await addNote({
        title: String(args.title || args.description).trim().slice(0, 60),
        description: String(args.description || args.title || '').trim(),
        category: args.category || 'Personal',
        tags: [],
        color: 'violet',
      });
      executedAny = true;
      actionMeta = { actionLabel: 'Open Notes', actionPath: '/notes' };
    } else if (name === 'schedule_event' && isAuthenticated && addEvent && args.title) {
      await addEvent({
        title: String(args.title).trim(),
        date: args.date || localISO(),
        time: args.time || '10:00',
        category: ['work', 'meeting', 'personal', 'urgent'].includes(args.category) ? args.category : 'work',
        description: '',
        reminder: false,
      });
      executedAny = true;
      actionMeta = { actionLabel: 'Open Calendar', actionPath: '/calendar' };
    } else if (name === 'toggle_setting' && updateSetting && args.key) {
      if (args.key === 'topBarQuotes' && ctx.isMobile) {
        continue;
      }
      updateSetting(args.key, Boolean(args.value));
      executedAny = true;
    } else if (name === 'navigate_page' && args.path && navigate) {
      const publicPaths = ['/login', '/signup', '/landing'];
      if (isAuthenticated || publicPaths.includes(args.path)) {
        navigate(args.path);
        executedAny = true;
      } else if (!actionMeta) {
        actionMeta = { actionLabel: 'Sign In', actionPath: '/login' };
      }
    }
  }

  if (executedAny && playChime) {
    playChime('success');
  } else if (playChime) {
    playChime('pop');
  }

  return actionMeta;
}

/**
 * Executes a natural-language command via Gemini API (/api/odee-chat) with
 * offline/local regex rule fallback so Odee works everywhere seamlessly.
 * Returns { reply, mood, actionLabel?, actionPath?, interactionId? }.
 */
export async function executeOdeeCommand(rawInput, ctx) {
  const input = (rawInput || '').trim();
  if (!input) {
    return { mood: 'curious', reply: 'Ask me anything or tell me what to do! Try "Summarize my day" or "Change theme to Sky Mint".' };
  }

  // Try live Gemini API endpoint first (supports natural conversation + workspace tool calling)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);
  try {
    const todayIso = localISO();
    const pendingTasks = (ctx.tasks || [])
      .filter((t) => t.status !== 'Completed')
      .slice(0, 12)
      .map((t) => ({ title: t.title, priority: t.priority, dueDate: t.dueDate, status: t.status }));
    const recentNotes = (ctx.notes || [])
      .slice(0, 8)
      .map((n) => ({ title: n.title, category: n.category, pinned: Boolean(n.pinned) }));
    const upcomingEvents = (ctx.events || [])
      .filter((e) => e.date >= todayIso)
      .slice(0, 10)
      .map((e) => ({ title: e.title, date: e.date, time: e.time, category: e.category }));

    const resp = await fetch('/api/odee-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        message: input,
        buddyName: ctx.buddyName || 'Odee',
        history: (ctx.history || []).slice(-6),
        interactionId: ctx.interactionId || null,
        context: {
          todayIso,
          isAuthenticated: Boolean(ctx.isAuthenticated),
          isMobile: Boolean(ctx.isMobile),
          theme: ctx.theme || 'dark',
          odeeTheme: ctx.odeeTheme || 'sky-mint',
          pendingCount: (ctx.tasks || []).filter((t) => t.status !== 'Completed').length,
          completedCount: (ctx.tasks || []).filter((t) => t.status === 'Completed').length,
          notesCount: (ctx.notes || []).length,
          eventsCount: (ctx.events || []).length,
          pendingTasks,
          recentNotes,
          upcomingEvents,
        },
      }),
    });

    const contentType = resp.headers.get('content-type') || '';
    if (resp.ok && contentType.includes('application/json')) {
      const data = await resp.json();
      if (data && typeof data.reply === 'string' && !data.fallback) {
        const actionMeta = Array.isArray(data.actions)
          ? await applyOdeeActions(data.actions, ctx)
          : null;
        return {
          mood: data.mood || (data.actions?.length ? 'excited' : 'happy'),
          reply: data.reply,
          interactionId: data.interactionId || null,
          ...(actionMeta || {}),
        };
      }
      console.warn('[Odee] API returned fallback:', data?.error || 'unexpected response');
    } else if (contentType.includes('application/json')) {
      const errData = await resp.json().catch(() => ({}));
      console.warn(`[Odee] /api/odee-chat HTTP ${resp.status}:`, errData?.error || 'fallback active');
    } else {
      console.warn(`[Odee] /api/odee-chat returned non-JSON (${contentType || resp.status}); using local fallback.`);
    }
  } catch (err) {
    console.warn('[Odee] /api/odee-chat unavailable; using local fallback:', err?.message || err);
  } finally {
    clearTimeout(timeoutId);
  }

  return executeOdeeLocalRule(input, ctx);
}

async function executeOdeeLocalRule(rawInput, ctx) {
  const input = (rawInput || '').trim();
  const q = input.toLowerCase();
  const {
    isAuthenticated = Boolean(ctx?.addTask),
    buddyName = 'Odee',
    setTheme,
    updateSetting,
    addTask,
    addNote,
    addEvent,
    setTaskStatus,
    tasks = [],
    notes = [],
    events = [],
    navigate,
    playChime,
  } = ctx;

  if (!input) {
    return { mood: 'curious', reply: 'Tell me what to do! Try "Change theme to Sky Mint" or "Add task Review slides".' };
  }

  // 0. Friendly conversational greetings & small talk (offline fallback)
  if (/^(hi|hello|hey|yo|hiya|howdy|sup|good\s+(morning|afternoon|evening))[\s!?.]*$/i.test(q)) {
    if (playChime) playChime('pop');
    return {
      mood: 'happy',
      reply: `Hey there! I'm ${buddyName}. Ask me to switch themes, add tasks or notes, schedule an event, or summarize your day!`,
    };
  }

  if (/\b(how are you|how'?s it going|what'?s up)\b/.test(q)) {
    if (playChime) playChime('pop');
    return {
      mood: 'happy',
      reply: `Doing great and ready to help! Want me to check today's summary or tidy up your tasks?`,
    };
  }

  if (/\b(who are you|what can you do|help me)\b/.test(q)) {
    if (playChime) playChime('curious');
    return {
      mood: 'curious',
      reply: `I'm ${buddyName}, your OneDesk companion! I can chat, add tasks & notes, schedule calendar events, switch themes, and jump you to any page.`,
    };
  }

  if (/^(thanks|thank you|thx|tysm|ty)[\s!?.]*$/i.test(q)) {
    if (playChime) playChime('success');
    return {
      mood: 'excited',
      reply: `Anytime! Let me know whenever you need another hand.`,
    };
  }

  // 1. Random workspace theme
  if (/\b(random|surprise)\b.*\btheme\b|\bsurprise theme\b/.test(q)) {
    const available = THEMES.filter((t) => !t.comingSoon);
    const pick = available[Math.floor(Math.random() * available.length)];
    if (pick && setTheme) {
      setTheme(pick.id);
      if (playChime) playChime('success');
      return {
        mood: 'excited',
        reply: `Surprise! Switched your workspace theme to ${pick.name}.`,
        ...(isAuthenticated ? { actionLabel: 'Browse Themes', actionPath: '/settings/appearance' } : {}),
      };
    }
  }

  // 2. Change Odee's own color palette (explicit mention of odee / buddy / your / orb + color/theme/palette)
  if (/\b(odee|buddy|your|yourself|orb)\b/.test(q) && /\b(theme|color|colour|palette|style|look)\b/.test(q)) {
    const pal = findOdeePalette(q);
    if (pal) {
      updateSetting?.('odeeTheme', pal.id);
      if (playChime) playChime('success');
      return {
        mood: 'excited',
        reply: `Ooh, love it! Changed my orb palette to ${pal.label}.`,
        ...(isAuthenticated ? { actionLabel: `${buddyName} Settings`, actionPath: '/settings/odee' } : {}),
      };
    }
    return {
      mood: 'curious',
      reply: `You can try my bright palettes: ${ODEE_THEMES.map((p) => p.label).join(', ')}. Say "change your color to Cotton Candy"!`,
    };
  }

  // 3. Rename buddy ("rename yourself to Nova", "rename odee to Spark", "call you Mochi")
  const renameMatch = input.match(/(?:rename\s+(?:yourself|odee|buddy|you)|call\s+(?:yourself|you)|change\s+(?:your|odee'?s?)\s+name)\s+(?:to|as)?\s*["']?([a-zA-Z0-9 _-]{1,18})["']?/i);
  if (renameMatch && renameMatch[1]) {
    const nextName = renameMatch[1].trim();
    if (nextName) {
      updateSetting?.('odeeName', nextName);
      if (playChime) playChime('success');
      return {
        mood: 'excited',
        reply: `Yay! You can call me ${nextName} from now on!`,
      };
    }
  }

  // 4. Dark Mode / Light Mode toggle for active theme, or switching Workspace Theme
  const currentThemeId = ctx?.theme || 'dark';
  const currentlyDark = !isLightThemeMode(currentThemeId);
  const mentionsSpecificPalette = /\b(midnight|daylight|sky\s*mint|skymint|peach|cotton\s*candy|candy|sunny\s*citrus|citrus|yellow|lemon|matcha|mint|pearl\s*rose|pearl|aurora|ice|notebook|paper|journal)\b/i.test(q);

  if (
    !mentionsSpecificPalette &&
    (/\b(dark\s*mode|light\s*mode|night\s*mode|day\s*mode)\b/i.test(q) ||
      /\b(turn|switch|toggle|enable|disable|set|make)\b.*\b(dark|light)\b/i.test(q) ||
      /^(dark|light)$/i.test(q))
  ) {
    const isToggleVerb = /\btoggle\b/i.test(q) && !/\b(on|off|enable|disable|to\s+dark|to\s+light)\b/i.test(q);
    const wantLight = /\b(light|day|off|disable)\b/i.test(q) && !/\b(turn\s+on\s+dark|enable\s+dark)\b/i.test(q);
    const enableDark = isToggleVerb ? !currentlyDark : !wantLight;
    const nextId = toDarkModeVariant(currentThemeId, enableDark);
    const nextObj = THEMES.find((t) => t.id === nextId);
    setTheme?.(nextId);
    if (playChime) playChime('success');
    return {
      mood: 'excited',
      reply: `Turned ${enableDark ? 'on' : 'off'} Dark Mode — switched to ${nextObj?.name || nextId}!`,
      ...(isAuthenticated ? { actionLabel: 'Browse Themes', actionPath: '/settings/appearance' } : {}),
    };
  }

  if (
    /\b(theme|mode|appearance|palette|background)\b/.test(q) ||
    /^(switch|change|set|make|use|apply)\s+(it\s+)?(to\s+)?(dark|light|midnight|daylight|(sky\s*mint|peach\s*bloom|cotton\s*candy|sunny\s*citrus|matcha\s*frost|pearl\s*rose|aurora\s*ice)(\s+dark)?|notebook(\s+light)?)/i.test(q)
  ) {
    const targetTheme = findWorkspaceTheme(q);
    if (targetTheme) {
      if (targetTheme.comingSoon) {
        return {
          mood: 'thinking',
          reply: `${targetTheme.name} is still marked Coming Soon! Try Notebook Light, Sky Mint, or Midnight instead.`,
          ...(isAuthenticated ? { actionLabel: 'Open Themes', actionPath: '/settings/appearance' } : {}),
        };
      }
      const explicitlyLight = /\b(light|bright|day)\b/i.test(q);
      const explicitlyDark = /\b(dark|night)\b/i.test(q);
      const resolvedId =
        targetTheme.id === 'light' || targetTheme.id === 'dark' || targetTheme.id === 'notebook-light'
          ? targetTheme.id
          : explicitlyDark
          ? toDarkModeVariant(targetTheme.id, true)
          : explicitlyLight
          ? toDarkModeVariant(targetTheme.id, false)
          : toDarkModeVariant(targetTheme.id, currentlyDark);
      const resolvedObj = THEMES.find((t) => t.id === resolvedId) || targetTheme;
      setTheme?.(resolvedObj.id);
      if (playChime) playChime('success');
      return {
        mood: 'excited',
        reply: `Done! Switched your website theme to ${resolvedObj.name}.`,
        ...(isAuthenticated ? { actionLabel: 'All Themes', actionPath: '/settings/appearance' } : {}),
      };
    }

    const palDirect = findOdeePalette(q);
    if (palDirect) {
      updateSetting?.('odeeTheme', palDirect.id);
      if (playChime) playChime('success');
      return {
        mood: 'excited',
        reply: `Updated my glow palette to bright ${palDirect.label}!`,
      };
    }
    return {
      mood: 'curious',
      reply: `Which theme should I apply? Available: ${getDisplayThemes(currentlyDark).filter((t) => !t.comingSoon).map((t) => t.name).join(', ')} (plus Dark Mode!).`,
      ...(isAuthenticated ? { actionLabel: 'View Themes', actionPath: '/settings/appearance' } : {}),
    };
  }

  // 5. Complete / finish an existing task
  const completeMatch = input.match(/(?:complete|finish|mark\s+done|check\s+off|done)\s+(?:task\s+)?["']?(.+?)["']?$/i);
  if (completeMatch && completeMatch[1] && !/\b(new|add|create)\b/.test(q)) {
    if (!isAuthenticated || !setTaskStatus) {
      return {
        mood: 'curious',
        reply: 'Sign in first so I can update your personal tasks! You can switch workspace themes or customize my look right here.',
        actionLabel: 'Go to Sign In',
        actionPath: '/login',
      };
    }
    if (tasks.length > 0) {
      const search = completeMatch[1].replace(/\s+as\s+done$/i, '').trim().toLowerCase();
      const pending = tasks.filter((t) => t.status !== 'Completed');
      const hit = pending.find((t) => t.title.toLowerCase().includes(search));
      if (hit) {
        await setTaskStatus(hit.id, 'Completed');
        if (playChime) playChime('success');
        return {
          mood: 'excited',
          reply: `Nice! Marked "${hit.title}" as completed.`,
          actionLabel: 'View Tasks',
          actionPath: '/tasks',
        };
      }
    }
  }

  // 6. Add Task ("add task buy milk", "create high priority task review PR")
  const taskMatch = input.match(/(?:add|create|new|make|remind\s+me\s+to)\s+(?:(?:high|medium|low)\s+priority\s+)?(?:a\s+)?(?:task|todo|to-do)\s*(?::|-)?\s*(.+)/i)
    || input.match(/^remind\s+me\s+to\s+(.+)/i);
  if (taskMatch && taskMatch[1]) {
    if (!isAuthenticated || !addTask) {
      return {
        mood: 'curious',
        reply: 'Sign in first so I can save tasks to your workspace! Meanwhile, ask me to switch themes or rename me.',
        actionLabel: 'Go to Sign In',
        actionPath: '/login',
      };
    }
    let rawTitle = taskMatch[1].trim();
    let priority = 'Medium';
    if (/\bhigh(?:\s+priority)?\b/i.test(input)) priority = 'High';
    else if (/\blow(?:\s+priority)?\b/i.test(input)) priority = 'Low';
    rawTitle = rawTitle.replace(/\b(high|medium|low)\s+priority\b/gi, '').trim();
    const dueDate = /\btomorrow\b/i.test(q) ? localISO(new Date(Date.now() + 86400000)) : localISO();
    if (rawTitle) {
      await addTask({
        title: rawTitle,
        priority,
        dueDate,
        category: 'General',
        status: 'Todo',
        description: '',
      });
      if (playChime) playChime('success');
      return {
        mood: 'excited',
        reply: `Added ${priority}-priority task: "${rawTitle}" (Due ${/\btomorrow\b/i.test(q) ? 'Tomorrow' : 'Today'}).`,
        actionLabel: 'Open Tasks',
        actionPath: '/tasks',
      };
    }
  }

  // 7. Add Note ("add note ...", "create note ...", "take note ...")
  const noteMatch = input.match(/(?:add|create|take|write|new)\s+(?:a\s+)?note\s*(?::|-)?\s*(.+)/i);
  if (noteMatch && noteMatch[1]) {
    if (!isAuthenticated || !addNote) {
      return {
        mood: 'curious',
        reply: 'Sign in first so I can save notes to your account! Feel free to try themes or rename me right now.',
        actionLabel: 'Go to Sign In',
        actionPath: '/login',
      };
    }
    const body = noteMatch[1].trim();
    const parts = body.split(/:\s*(.+)/);
    const title = parts.length > 1 ? parts[0].trim() : body.slice(0, 42);
    const description = parts.length > 1 ? parts[1].trim() : body;
    await addNote({
      title,
      description,
      category: 'Personal',
      tags: [],
      color: 'violet',
    });
    if (playChime) playChime('success');
    return {
      mood: 'happy',
      reply: `Saved quick note: "${title}".`,
      actionLabel: 'Open Notes',
      actionPath: '/notes',
    };
  }

  // 8. Schedule Calendar Event ("schedule call tomorrow at 3pm", "add event standup at 09:00")
  const eventMatch = input.match(/(?:schedule|book|add\s+(?:a\s+)?(?:calendar\s+)?event|create\s+event)\s*(?::|-)?\s*(.+)/i);
  if (eventMatch && eventMatch[1]) {
    if (!isAuthenticated || !addEvent) {
      return {
        mood: 'curious',
        reply: 'Sign in first so I can schedule events onto your calendar!',
        actionLabel: 'Go to Sign In',
        actionPath: '/login',
      };
    }
    let rawEv = eventMatch[1].trim();
    const parsedTime = parseTimeString(rawEv) || '10:00';
    const isTomorrow = /\btomorrow\b/i.test(rawEv);
    const date = isTomorrow ? localISO(new Date(Date.now() + 86400000)) : localISO();
    const cleanTitle = rawEv
      .replace(/\b(today|tomorrow)\b/gi, '')
      .replace(/\bat\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim() || 'Scheduled Event';
    await addEvent({
      title: cleanTitle,
      date,
      time: parsedTime,
      category: 'work',
      description: '',
      reminder: false,
    });
    if (playChime) playChime('success');
    return {
      mood: 'excited',
      reply: `Scheduled "${cleanTitle}" for ${isTomorrow ? 'Tomorrow' : 'Today'} at ${parsedTime}.`,
      actionLabel: 'Open Calendar',
      actionPath: '/calendar',
    };
  }

  // 9. Settings & UI Toggles
  if (/\b(quote|quotes|split\s*nav|split\s*bar|top\s*bar|top\s*navbar|split\s+(the\s+)?(top\s+)?(bar|nav|navbar))\b/.test(q)) {
    if (ctx?.isMobile) {
      if (playChime) playChime('curious');
      return {
        mood: 'curious',
        reply: 'The split top bar and Top Bar Hourly Quotes toggle are only available on desktop and larger screens—phones use the compact bottom navigation dock instead!',
      };
    }
    const turnOff = /\b(off|disable|hide|split|divide|remove)\b/.test(q);
    const turnOn = /\b(on|enable|show|join|restore)\b/.test(q);
    if (turnOff || turnOn) {
      const nextVal = turnOn ? true : false;
      updateSetting?.('topBarQuotes', nextVal);
      if (playChime) playChime('pop');
      return {
        mood: 'wink',
        reply: nextVal
          ? 'Joined the top navbar back together with Hourly Quotes ON!'
          : 'Turned Hourly Quotes OFF — your top navbar smoothly split into corner bubble bars!',
      };
    }
  }

  if (/\b(sound|sounds|audio|chime|chimes|mute|unmute)\b/.test(q)) {
    const mute = /\b(off|mute|disable|quiet|silent)\b/.test(q);
    updateSetting?.('soundEffects', !mute);
    return {
      mood: mute ? 'sleepy' : 'happy',
      reply: mute ? 'Muted sound effects.' : 'Turned interactive sound chimes ON!',
    };
  }

  if (/\b(wave|waves|fiber|fibers)\b/.test(q)) {
    const off = /\b(off|disable|hide|stop)\b/.test(q);
    updateSetting?.('ghostFibers', !off);
    if (playChime) playChime('pop');
    return {
      mood: 'happy',
      reply: off ? 'Hid ambient background wave fibers.' : 'Enabled ambient background wave fibers!',
    };
  }

  if (/\breset\b.*\b(position|pos)\b/.test(q)) {
    window.dispatchEvent(new CustomEvent('onedesk:reset-odee-pos'));
    return { mood: 'happy', reply: 'Snapped back to my default corner!' };
  }

  // 10. Live Workspace Summary / Today Overview
  if (/\b(summary|summarize|overview|status|what'?s\s+today|my\s+day|how\s+many|count)\b/.test(q)) {
    if (!isAuthenticated) {
      return {
        mood: 'curious',
        reply: 'Sign in first so I can summarize your tasks, events, and notes for today!',
        actionLabel: 'Go to Sign In',
        actionPath: '/login',
      };
    }
    const todayIso = localISO();
    const pending = tasks.filter((t) => t.status !== 'Completed');
    const dueToday = pending.filter((t) => t.dueDate === todayIso);
    const evToday = events.filter((e) => e.date === todayIso);
    if (playChime) playChime('pop');
    return {
      mood: 'thinking',
      reply: `You have ${pending.length} pending ${pending.length === 1 ? 'task' : 'tasks'} (${dueToday.length} due today), ${evToday.length} ${evToday.length === 1 ? 'event' : 'events'} today, and ${notes.length} saved notes.`,
      actionLabel: 'View Dashboard',
      actionPath: '/',
    };
  }

  // 11. Page Navigation ("open calendar", "go to notes", "play bubble pop", "go to signup")
  const navTargets = [
    { keys: ['sign in', 'signin', 'login'], path: '/login', label: 'Sign In', isPublic: true },
    { keys: ['sign up', 'signup', 'create account', 'register'], path: '/signup', label: 'Create Account', isPublic: true },
    { keys: ['landing', 'showcase', 'intro', 'about'], path: '/landing', label: 'Landing Showcase', isPublic: true },
    { keys: ['reaction speed', 'reflex', 'reaction'], path: '/fun-zone/reaction-speed', label: 'Reaction Speed' },
    { keys: ['one stroke', 'one-stroke'], path: '/fun-zone/one-stroke', label: 'One-Stroke Path' },
    { keys: ['echo grid', 'memory grid'], path: '/fun-zone/echo-grid', label: 'Echo Grid' },
    { keys: ['bubble pop', 'zen bubble', 'grid clear', 'play game'], path: '/fun-zone/bubble-pop', label: 'Zen Bubble Pop' },
    { keys: ['fun zone', 'funzone', 'arcade', 'games'], path: '/fun-zone', label: 'Fun Zone' },
    { keys: ['calendar', 'schedule', 'agenda', 'planner'], path: '/calendar', label: 'Schedule' },
    { keys: ['tasks', 'todo', 'kanban'], path: '/tasks', label: 'Tasks' },
    { keys: ['notes', 'scratchpad', 'journal'], path: '/notes', label: 'Notes' },
    { keys: ['appearance', 'themes'], path: '/settings/appearance', label: 'Appearance & Themes' },
    { keys: ['odee settings', 'buddy settings'], path: '/settings/odee', label: `${buddyName} Settings` },
    { keys: ['settings', 'preferences'], path: '/settings', label: 'Settings' },
    { keys: ['home', 'dashboard'], path: '/', label: 'Dashboard' },
  ];
  if (/\b(open|go\s+to|show|visit|take\s+me|navigate|play|launch)\b/.test(q)) {
    for (const target of navTargets) {
      if (target.keys.some((k) => q.includes(k))) {
        if (!target.isPublic && !isAuthenticated) {
          return {
            mood: 'curious',
            reply: `${target.label} is inside your workspace — sign in first to open it!`,
            actionLabel: 'Sign In',
            actionPath: '/login',
          };
        }
        navigate?.(target.path);
        if (playChime) playChime('pop');
        return {
          mood: 'excited',
          reply: `Taking you straight to ${target.label}!`,
        };
      }
    }
  }

  // 12. Friendly Fallback with Examples
  return {
    mood: 'thinking',
    reply: isAuthenticated
      ? `I can run actions right here! Try: "Change theme to Sky Mint", "Add task Review slides", "Schedule call at 4pm", "Take note Project idea", or "Summarize today".`
      : `I can run actions right here! Try: "Change theme to Sky Mint", "Switch to Notebook Light", "Rename yourself to Nova", "Turn off waves", or "Go to Sign Up".`,
  };
}
