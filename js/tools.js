/**
 * QR Code Studio — 14 Everyday & Event Tool Schemas (Hong Kong Traditional Chinese)
 */
(function (root) {
  'use strict';

  function escWifi(str) {
    return String(str || '').replace(/([\\;,:"])/g, '\\$1');
  }

  function escVcard(str) {
    return String(str || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  }

  function formatIcsDate(dtLocal) {
    if (!dtLocal) return '';
    // YYYY-MM-DDTHH:MM -> YYYYMMDDTHHMM00
    return dtLocal.replace(/[-:]/g, '') + '00';
  }

  function normalizeUrl(raw) {
    const val = (raw || '').trim();
    if (!val) return '';
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(val)) return val;
    return 'https://' + val;
  }

  function cleanPhone(code, num) {
    const c = (code || '').trim();
    const n = (num || '').replace(/[\s\-()]/g, '');
    if (!n) return '';
    if (n.startsWith('+')) return n;
    return (c ? c : '') + n;
  }

  const TOOLS = [
    // ==================== 基本格式 (7) ====================
    {
      id: 'url',
      category: 'basic',
      name: '網址',
      keywords: 'url link 網頁 網站 連結 http https',
      subtitle: '輸入任何網站連結，掃描後直接於手機瀏覽器開啟',
      badgeBg: '#E8F3FE',
      badgeColor: '#2575E6',
      defaultCaption: '掃描開啟網頁',
      defaultLogo: 'link',
      icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
      fields: [
        {
          name: 'url',
          label: '網址連結',
          type: 'url',
          required: true,
          placeholder: 'https://www.example.com.hk',
          hint: '若未填寫 https://，系統會自動補上'
        }
      ],
      sample: { url: 'https://www.gov.hk/tc/' },
      build: (v) => normalizeUrl(v.url)
    },
    {
      id: 'text',
      category: 'basic',
      name: '純文字',
      keywords: 'text note 文字 筆記 備忘 公告 密碼 序號',
      subtitle: '將備忘、編號或短訊文字編成離線即可閱讀的 QR Code',
      badgeBg: '#F1EDFE',
      badgeColor: '#7252E8',
      defaultCaption: '掃描查看文字',
      defaultLogo: 'none',
      icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="12" y2="16"/></svg>',
      fields: [
        {
          name: 'text',
          label: '文字內容',
          type: 'textarea',
          required: true,
          placeholder: '輸入你想顯示的文字內容（支援中英文及換行）...'
        }
      ],
      sample: { text: '歡迎參加週末市集！憑此二維碼可於服務台免費領取紀念貼紙一張。' },
      build: (v) => (v.text || '').trim()
    },
    {
      id: 'map',
      category: 'basic',
      name: '地圖位置',
      keywords: 'map location address google 地圖 地址 導航 位置 交通',
      subtitle: '掃描後直接開啟 Google Maps 導航至指定地點或座標',
      badgeBg: '#E6F6EE',
      badgeColor: '#199461',
      defaultCaption: '掃描開啟地圖導航',
      defaultLogo: 'map',
      icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
      fields: [
        {
          name: 'place',
          label: '地點名稱或地址',
          type: 'text',
          required: true,
          placeholder: '例如：香港中環天星碼頭 / 西九文化區藝術公園'
        },
        {
          name: 'coords',
          label: '經緯度座標（選填，優先定位）',
          type: 'text',
          placeholder: '例如：22.2819,114.1589',
          hint: '留空會直接使用上方地址於 Google Maps 搜尋'
        }
      ],
      sample: { place: '香港西九文化區藝術公園', coords: '' },
      build: (v) => {
        const q = (v.coords || '').trim() || (v.place || '').trim();
        if (!q) return '';
        return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
      }
    },
    {
      id: 'calendar',
      category: 'basic',
      name: '行事曆',
      keywords: 'calendar event schedule 行事曆 日程 活動時間 提醒 會議',
      subtitle: '掃描後一鍵將活動時間同地點加入手機行事曆',
      badgeBg: '#FEF3E2',
      badgeColor: '#D47B1E',
      defaultCaption: '掃描加入行事曆',
      defaultLogo: 'event',
      icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
      fields: [
        { name: 'title', label: '活動名稱', type: 'text', required: true, placeholder: '例如：社區義工簡介會' },
        {
          row: [
            { name: 'start', label: '開始時間', type: 'datetime-local', required: true },
            { name: 'end', label: '結束時間', type: 'datetime-local' }
          ]
        },
        { name: 'location', label: '活動地點', type: 'text', placeholder: '例如：灣仔修頓場館 2 樓禮堂' },
        { name: 'desc', label: '備註說明（選填）', type: 'textarea', placeholder: '請提前 10 分鐘到場登記' }
      ],
      sample: {
        title: '週末咖啡手沖體驗班',
        start: '2026-12-30T14:30',
        end: '2026-12-30T16:30',
        location: '銅鑼灣利園三期 302 室',
        desc: '已包括所有咖啡豆及手沖器具，歡迎準時出席。'
      },
      build: (v) => {
        const title = (v.title || '').trim();
        const start = formatIcsDate(v.start);
        if (!title || !start) return '';
        const end = formatIcsDate(v.end) || start;
        const lines = [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'BEGIN:VEVENT',
          'SUMMARY:' + title,
          'DTSTART:' + start,
          'DTEND:' + end
        ];
        if ((v.location || '').trim()) lines.push('LOCATION:' + v.location.trim());
        if ((v.desc || '').trim()) lines.push('DESCRIPTION:' + v.desc.trim().replace(/\n/g, '\\n'));
        lines.push('END:VEVENT', 'END:VCALENDAR');
        return lines.join('\n');
      }
    },
    {
      id: 'vcard',
      category: 'basic',
      name: '聯絡人',
      keywords: 'vcard contact card 通訊錄 聯絡人 名片 電子名片 電話',
      subtitle: '製作成電子名片，掃描即時將姓名、電話同電郵存入通訊錄',
      badgeBg: '#FCECF1',
      badgeColor: '#D14575',
      defaultCaption: '掃描儲存聯絡人',
      defaultLogo: 'contact',
      icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="10" r="2.8"/><path d="M8 17c.6-2 2.2-3 4-3s3.4 1 4 3"/></svg>',
      fields: [
        {
          row: [
            { name: 'fullName', label: '姓名', type: 'text', required: true, placeholder: '例如：陳大文' },
            { name: 'phone', label: '聯絡電話', type: 'tel', placeholder: '+852 9123 4567' }
          ]
        },
        {
          row: [
            { name: 'org', label: '公司 / 機構', type: 'text', placeholder: '例如：海港創意工作室' },
            { name: 'title', label: '職稱', type: 'text', placeholder: '例如：項目經理' }
          ]
        },
        {
          row: [
            { name: 'email', label: '電子郵件', type: 'email', placeholder: 'david@example.hk' },
            { name: 'website', label: '個人 / 公司網址', type: 'url', placeholder: 'https://example.hk' }
          ]
        }
      ],
      sample: {
        fullName: '陳大文 David Chan',
        phone: '+852 9123 4567',
        org: '海港創意工作室',
        title: '項目統籌',
        email: 'david@harbourstudio.hk',
        website: 'https://harbourstudio.hk'
      },
      build: (v) => {
        const fn = (v.fullName || '').trim();
        if (!fn) return '';
        const lines = [
          'BEGIN:VCARD',
          'VERSION:3.0',
          'N:' + escVcard(fn) + ';;;;',
          'FN:' + escVcard(fn)
        ];
        if ((v.org || '').trim()) lines.push('ORG:' + escVcard(v.org.trim()));
        if ((v.title || '').trim()) lines.push('TITLE:' + escVcard(v.title.trim()));
        if ((v.phone || '').trim()) lines.push('TEL;TYPE=CELL:' + v.phone.trim());
        if ((v.email || '').trim()) lines.push('EMAIL:' + v.email.trim());
        if ((v.website || '').trim()) lines.push('URL:' + normalizeUrl(v.website));
        lines.push('END:VCARD');
        return lines.join('\n');
      }
    },
    {
      id: 'phone',
      category: 'basic',
      name: '撥打電話',
      keywords: 'phone call tel 撥電話 熱線 聯絡電話 客服',
      subtitle: '掃描後立即彈出撥號畫面，方便查詢熱線或緊急聯絡',
      badgeBg: '#E5F5F7',
      badgeColor: '#158696',
      defaultCaption: '掃描立即致電',
      defaultLogo: 'none',
      icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
      fields: [
        {
          phoneRow: true,
          codeName: 'countryCode',
          numName: 'phone',
          label: '電話號碼',
          defaultCode: '+852',
          placeholder: '2345 6789'
        }
      ],
      sample: { countryCode: '+852', phone: '2345 6789' },
      build: (v) => {
        const full = cleanPhone(v.countryCode, v.phone);
        return full ? 'tel:' + full : '';
      }
    },
    {
      id: 'wifi',
      category: 'basic',
      name: 'Wi-Fi',
      keywords: 'wifi wlan 網路 網絡 免費上網 密碼 連線',
      subtitle: '賓客掃描即自動連接指定 Wi-Fi，免手動輸入複雜密碼',
      badgeBg: '#FAF3E3',
      badgeColor: '#B57B14',
      defaultCaption: '掃描連接免費 Wi-Fi',
      defaultLogo: 'wifi',
      tip: 'Wi-Fi 密碼只會喺你嘅瀏覽器本機編碼，絕不會傳送至任何伺服器。',
      icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="19.5" r="1.3" fill="currentColor"/></svg>',
      fields: [
        { name: 'ssid', label: 'Wi-Fi 名稱（SSID）', type: 'text', required: true, placeholder: '例如：Studio_Guest_5G' },
        {
          row: [
            { name: 'password', label: 'Wi-Fi 密碼', type: 'text', placeholder: '無密碼可留空' },
            {
              name: 'encryption',
              label: '加密方式',
              type: 'select',
              options: [
                { value: 'WPA', label: 'WPA / WPA2 / WPA3（最常見）' },
                { value: 'WEP', label: 'WEP' },
                { value: 'nopass', label: '無密碼（開放網絡）' }
              ]
            }
          ]
        },
        { name: 'hidden', label: '這是一個隱藏 SSID 網絡', type: 'checkbox' }
      ],
      sample: { ssid: 'Harbour_Guest_5G', password: 'Welcome2026!', encryption: 'WPA', hidden: false },
      build: (v) => {
        const ssid = (v.ssid || '').trim();
        if (!ssid) return '';
        const enc = v.encryption || 'WPA';
        const pass = enc === 'nopass' ? '' : (v.password || '');
        const hid = v.hidden ? 'true' : 'false';
        return `WIFI:T:${enc};S:${escWifi(ssid)};P:${escWifi(pass)};H:${hid};;`;
      }
    },

    // ==================== 日常與活動常用 (7) ====================
    {
      id: 'whatsapp',
      category: 'daily',
      name: 'WhatsApp',
      keywords: 'whatsapp wa 客服 查詢 聯絡 訊息 對話 即時通訊',
      subtitle: '掃描後直接開啟 WhatsApp 對話，仲可以預先填好查詢訊息',
      badgeBg: '#E4F7EC',
      badgeColor: '#189E4F',
      defaultCaption: 'WhatsApp 聯絡我們',
      defaultLogo: 'whatsapp',
      tip: '無需對方先儲存你的電話號碼，掃描即可直接發送 WhatsApp 訊息。',
      icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
      fields: [
        {
          phoneRow: true,
          codeName: 'countryCode',
          numName: 'phone',
          label: 'WhatsApp 號碼',
          defaultCode: '852',
          placeholder: '9123 4567'
        },
        {
          name: 'message',
          label: '預設開場訊息（選填）',
          type: 'textarea',
          placeholder: '例如：你好！我想查詢活動報名詳情。'
        }
      ],
      sample: { countryCode: '852', phone: '9123 4567', message: '你好！我想查詢活動詳情同預約時間。' },
      build: (v) => {
        const digits = ((v.countryCode || '') + (v.phone || '')).replace(/\D/g, '');
        if (!digits) return '';
        const msg = (v.message || '').trim();
        return msg
          ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
          : `https://wa.me/${digits}`;
      }
    },
    {
      id: 'event',
      category: 'daily',
      name: '活動報名',
      keywords: 'event registration form 活動 報名 表單 google form eventbrite 登記',
      subtitle: '貼上 Google Form 或報名網頁連結，配合海報邊框即時印出',
      badgeBg: '#FDEEE8',
      badgeColor: '#D45A32',
      defaultCaption: '掃描立即報名',
      defaultLogo: 'event',
      tip: '建議配搭下方「邊框與標題 → 海報卡」模式，直接輸出帶活動標題嘅宣傳圖！',
      icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
      fields: [
        { name: 'eventName', label: '活動名稱（同步用作建議標題）', type: 'text', placeholder: '例如：2026 春季親子工作坊' },
        { name: 'formUrl', label: '報名表單網址', type: 'url', required: true, placeholder: 'https://forms.gle/xxxxxxxx' }
      ],
      sample: { eventName: '週末手作市集工作坊報名', formUrl: 'https://forms.gle/exampleWorkshop2026' },
      build: (v) => normalizeUrl(v.formUrl)
    },
    {
      id: 'share',
      category: 'daily',
      name: '檔案分享',
      keywords: 'file drive notion pdf 檔案 教材 簡報 講義 雲端 分享 筆記',
      subtitle: '分享 Google Drive、Notion、PDF 講義或相簿連結',
      badgeBg: '#EEEFFE',
      badgeColor: '#5461E8',
      defaultCaption: '掃描下載檔案',
      defaultLogo: 'link',
      tip: '提醒：若分享 Google Drive 檔案，請確認已將權限設為「知道連結的任何人均可檢視」。',
      icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
      fields: [
        { name: 'docTitle', label: '檔案或教材名稱（選填）', type: 'text', placeholder: '例如：第一課簡報 PDF / 活動相簿' },
        { name: 'shareUrl', label: '雲端分享連結', type: 'url', required: true, placeholder: 'https://drive.google.com/file/d/...' }
      ],
      sample: { docTitle: '活動流程與資料包 PDF', shareUrl: 'https://drive.google.com/drive/folders/example-pack' },
      build: (v) => normalizeUrl(v.shareUrl)
    },
    {
      id: 'feedback',
      category: 'daily',
      name: '意見回饋',
      keywords: 'feedback survey review 意見 回饋 問卷 評價 滿意度 收集',
      subtitle: '活動結束或服務完成後，讓參加者一掃即填問卷或評價',
      badgeBg: '#FBEAF2',
      badgeColor: '#C44584',
      defaultCaption: '掃描填寫意見',
      defaultLogo: 'scan',
      icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="13" y2="13"/></svg>',
      fields: [
        { name: 'surveyTitle', label: '問卷名稱（選填）', type: 'text', placeholder: '例如：活動滿意度調查' },
        { name: 'surveyUrl', label: '問卷 / 評價頁網址', type: 'url', required: true, placeholder: 'https://forms.gle/feedback...' }
      ],
      sample: { surveyTitle: '活動意見回饋表', surveyUrl: 'https://forms.gle/exampleFeedback2026' },
      build: (v) => normalizeUrl(v.surveyUrl)
    },
    {
      id: 'social',
      category: 'daily',
      name: '社交媒體',
      keywords: 'social instagram ig facebook fb youtube threads line linkedin 社交 專頁 追蹤',
      subtitle: '輸入帳號名稱或連結，快速引導追蹤 IG、Facebook、YouTube 或 LINE',
      badgeBg: '#EDF2FE',
      badgeColor: '#3B66E0',
      defaultCaption: '掃描追蹤我們',
      defaultLogo: 'link',
      icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
      fields: [
        {
          name: 'platform',
          label: '選擇平台',
          type: 'select',
          options: [
            { value: 'instagram', label: 'Instagram (@帳號)' },
            { value: 'threads', label: 'Threads (@帳號)' },
            { value: 'facebook', label: 'Facebook 專頁' },
            { value: 'youtube', label: 'YouTube 頻道' },
            { value: 'line', label: 'LINE 官方帳號 / ID' },
            { value: 'custom', label: '其他社交連結（貼上完整網址）' }
          ]
        },
        {
          name: 'handle',
          label: '帳號 ID 或完整網址',
          type: 'text',
          required: true,
          placeholder: '例如：my_studio_hk 或貼上完整網址'
        }
      ],
      sample: { platform: 'instagram', handle: 'qr_studio_hk' },
      build: (v) => {
        const raw = (v.handle || '').trim();
        if (!raw) return '';
        if (/^https?:\/\//i.test(raw)) return raw;
        const clean = raw.replace(/^@/, '');
        switch (v.platform || 'instagram') {
          case 'instagram': return `https://www.instagram.com/${clean}/`;
          case 'threads': return `https://www.threads.net/@${clean}`;
          case 'facebook': return `https://www.facebook.com/${clean}`;
          case 'youtube': return `https://www.youtube.com/@${clean}`;
          case 'line': return `https://line.me/R/ti/p/${raw.startsWith('@') ? raw : '@' + clean}`;
          default: return normalizeUrl(raw);
        }
      }
    },
    {
      id: 'email',
      category: 'daily',
      name: '電子郵件',
      keywords: 'email mail mailto 電子郵件 電郵 寄信 查詢信箱',
      subtitle: '掃描後自動開啟電郵 App，並預先填好收件人、主旨同內文',
      badgeBg: '#EAF3F8',
      badgeColor: '#2F799E',
      defaultCaption: '掃描發送電郵',
      defaultLogo: 'mail',
      icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>',
      fields: [
        { name: 'to', label: '收件人電郵', type: 'email', required: true, placeholder: 'hello@example.hk' },
        { name: 'subject', label: '郵件主旨（選填）', type: 'text', placeholder: '例如：活動合作查詢' },
        { name: 'body', label: '預設內容（選填）', type: 'textarea', placeholder: '你好，我想進一步了解...' }
      ],
      sample: {
        to: 'info@harbourstudio.hk',
        subject: '活動場地預約查詢',
        body: '你好，我想查詢週末場地租借詳情，謝謝！'
      },
      build: (v) => {
        const to = (v.to || '').trim();
        if (!to) return '';
        const params = [];
        if ((v.subject || '').trim()) params.push('subject=' + encodeURIComponent(v.subject.trim()));
        if ((v.body || '').trim()) params.push('body=' + encodeURIComponent(v.body.trim()));
        return 'mailto:' + to + (params.length ? '?' + params.join('&') : '');
      }
    },
    {
      id: 'sms',
      category: 'daily',
      name: '短訊 SMS',
      keywords: 'sms message 短訊 簡訊 手機訊息 傳訊',
      subtitle: '掃描後直接開啟手機短訊，並帶入收件電話同預設訊息',
      badgeBg: '#FDF2E6',
      badgeColor: '#C9721F',
      defaultCaption: '掃描發送短訊',
      defaultLogo: 'none',
      icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2.5"/><line x1="9" y1="7" x2="15" y2="7"/><line x1="9" y1="11" x2="13" y2="11"/><circle cx="12" cy="17.5" r="0.8" fill="currentColor"/></svg>',
      fields: [
        {
          phoneRow: true,
          codeName: 'countryCode',
          numName: 'phone',
          label: '接收電話號碼',
          defaultCode: '+852',
          placeholder: '9123 4567'
        },
        { name: 'body', label: '預設短訊內容（選填）', type: 'textarea', placeholder: '例如：已到達集合地點，請聯絡我。' }
      ],
      sample: { countryCode: '+852', phone: '9123 4567', body: '你好，我想確認今日預約時間。' },
      build: (v) => {
        const num = cleanPhone(v.countryCode, v.phone);
        if (!num) return '';
        const body = (v.body || '').trim();
        return `SMSTO:${num}:${body}`;
      }
    }
  ];

  root.QrTools = {
    TOOLS,
    getToolById: (id) => TOOLS.find((t) => t.id === id) || TOOLS[0]
  };
})(window);
