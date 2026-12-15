let lang = 'en';
let outfits = [];
let groups = [];
let activeId = null;
let activeMode = 'outfit'; // 'outfit' | 'group'
let importing = false;
let pendingDeleteId = null;
let renameTargetId = null;
let pendingDeleteGroupId = null;
let renameGroupTargetId = null;
let pasteTargetId = null;
let pasteTargetMode = 'outfit'; // 'outfit' | 'group'
let groupDeleteClickGroupId = null;
let groupDeleteClickCount = 0;
let groupByGroup = true;
let compactSidebar = false;
let bpAnimColsVisible = false;
let tagColors = {};
let favColors = [];   // up to 10 saved colour swatches (global quick palette)
let expandedSections = {};   // section id -> true when the user has opened it (default: all collapsed)
let activeParticleLayer = 0; // which particle layer is being edited (0 = Principal, 1-4 = Sub 1-4)
let particleView = 'basic';  // 'basic' | 'advanced' view of the Particles panel
let activeMainTab = 'outfit'; // 'outfit' | 'title' | 'animations' | 'particles' | 'settings' | 'all'
let previewLayers = new Set([0]); // which layers are shown together in the Advanced preview
let advNoLimits = false;          // "no limits" toggle state, kept across repaints
let saveTimer;
let notifyTimer;
