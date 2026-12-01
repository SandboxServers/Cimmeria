-- REPL-style logic UAT for client patch 018-nm-target-frame-pcall.
--
--   lua5.1 data/client-patches/018-nm-target-frame-pcall/test/run.lua
--   python data/client-patches/018-nm-target-frame-pcall/test/run_lupa.py   (no system lua5.1)
--
-- Boots UnitFramesMod against stub windows and natives, appends this patch's
-- block, and makes single natives raise.
--
--   model  a clean-room model of the module's refresh steps; always runs
--   stock  the client's own UnitFrames.lua; set SGW_UI_DIR to a client's
--          Working/SGWGame/Content/UI. Skipped (not failed) without it unless
--          TARGET_FRAME_REQUIRE_REAL=1.
--
-- No CME file is read from the repo; the stock variant reads your client.
-- TEST ONLY / NOT TESTED LIVE.

local here = ((arg and arg[0]) or ''):match('^(.*)[/\\][^/\\]*$') or '.'
local patchDir = here..'/..'

local function readFile( path )
    local f = io.open(path, 'rb')
    if not f then return nil end
    local text = f:read('*a')
    f:close()
    return text
end

local BLOCK = assert(readFile(patchDir..'/TargetFramePcall.lua'), 'TargetFramePcall.lua not found')

local function eq( actual, expected, what )
    if actual ~= expected then
        error((what or 'value')..': expected '..tostring(expected)..', got '..tostring(actual), 2)
    end
end

--=============================================================================
-- Stub client. Windows record what is set on them; natives are driven by
-- `world`, which each scenario edits (failures are named there).
local function newEnv()
    local env = { printed = {}, printedByPrint = {}, world = { units = { [7] = { name = 'Titan', level = 40, hostility = 3 } },
                                          fail = {}, effects = {} } }
    local G = setmetatable({}, { __index = _G })
    env.G = G
    G.print = function( msg ) env.printedByPrint[#env.printedByPrint + 1] = msg end
    G.Debug = { log = function( _, msg ) env.printed[#env.printed + 1] = msg end }

    local function win( name )
        local w = { name = name, props = {}, text = '', shown = false, shows = 0 }
        function w:setText( t ) self.text = t end
        function w:setProperty( k, v ) self.props[k] = v end
        function w:show() self.shown = true; self.shows = self.shows + 1 end
        function w:hide() self.shown = false end
        function w:setVisible( v ) self.shown = v end
        function w:setID( id ) self.id = id end
        function w:getID() return self.id or 0 end
        function w:setWidth() end
        function w:setHeight() end
        function w:setPosition() end
        function w:subscribe() end
        function w:unsubscribe() end
        w.EventMoved, w.EventMouseButtonDown, w.EventMouseButtonUp, w.EventMouseEnters = 1, 2, 3, 4
        return w
    end
    for i = 1, 15 do
        for _, n in ipairs({ 'ContainerWin', 'FullFlash', 'PVPFlagContainer', 'PVPFlagImage', 'PVPFlagHighlight',
                             'HealthMeters', 'HealthAndFocusContainer', 'NoCoverImage', 'LowCoverImage',
                             'MidCoverImage', 'HighCoverImage', 'Picture', 'TargetFrame', 'NameText',
                             'LevelText', 'HealthText', 'FocusText' }) do
            G['UnitFrame'..i..n] = win(n)
        end
        for j = 1, 9 do
            G['UnitFrame'..i..'Buff'..j] = win('Buff'); G['UnitFrame'..i..'BuffCooldown'..j] = win('BC')
            G['UnitFrame'..i..'Debuff'..j] = win('Debuff'); G['UnitFrame'..i..'DebuffCooldown'..j] = win('DC')
        end
    end
    G._G = G
    G.UnitFramesWin = win('UnitFramesWin')
    G.CEGUI = { UDim = function() end, UVector2 = function() end }
    G.AggressionLevel = { Friendly = 1, Neutral = 2, Suspicious = 3, Hostile = 4, Default = 0 }
    G.CharCreate = { AlignmentSGU = 1, AlignmentPraxis = 2 }
    G.Stat = { Health = 1, Focus = 2 }
    G.Property = { PVPFlag = 5 }
    G.UIPortraitStyle = { Face = 1 }
    G.UIPortraitUpdate = { OneShot = 0 }
    G.Events = setmetatable({}, { __index = function() return 0 end })
    G.FlashManager = { startFlash = function() end, stopFlash = function() end }
    G.getOptionInfo = function() return { value = true } end
    G.setMaterialScalarProperty = function() end
    G.getSystemTime = function() return 0 end
    G.localize = function( _, s ) return s end
    local w = env.world
    G.unitExists = function( id ) return w.units[id] ~= nil end
    G.unitName = function( id )
        if w.fail.unitName then error('unitName: bad argument') end
        return w.units[id].name
    end
    G.unitLevel = function( id ) return w.units[id].level end
    G.unitHostilityToPlayer = function( id )
        if w.fail.hostility then error('unitHostilityToPlayer: bad unit') end
        return w.units[id].hostility
    end
    G.unitAlignmentId = function() return 1 end
    G.getUnitProperty = function() return 0 end
    G.getUnitStat = function( _, statID )
        if statID == G.Stat.Health then return { id = statID, current = 90, max = 100 } end
        return { id = statID, current = 40, max = 50 }
    end
    G.createCharacterPortrait = function()
        if w.fail.portrait then error('createCharacterPortrait: tolua type error '..tostring(w.fail.portrait)) end
    end
    G.getEffectCount = function() return #w.effects end
    G.getEffectInfo = function( _, i ) return w.effects[i] end
    return env
end

-- The clean-room model: the refresh steps in the order the client runs them.
local MODEL = [[
UnitFramesMod = { MAX_UNIT_FRAMES = 15, MAX_BUFF_SLOTS = 9, MAX_DEBUFF_SLOTS = 9,
                  UnitFrames = {}, TrackedUnits = {}, NameToFrame = {}, Colors = {} }
for _, level in pairs(AggressionLevel) do
    UnitFramesMod.Colors[level] = { Health = 'FF00FF00', Focus = 'FF00FFFF', Name = 'FF00FF00' }
end
for i = 1, 15 do
    local f = { InUse = false, UnitID = -1, Buffs = {}, Debuffs = {}, BuffCooldowns = {}, DebuffCooldowns = {} }
    for _, n in ipairs({ 'ContainerWin', 'Picture', 'NameText', 'LevelText', 'HealthText', 'FocusText',
                         'PVPFlagContainer', 'PVPFlagImage', 'PVPFlagHighlight' }) do f[n] = _G['UnitFrame'..i..n] end
    for j = 1, 9 do
        f.Buffs[j] = _G['UnitFrame'..i..'Buff'..j]; f.BuffCooldowns[j] = _G['UnitFrame'..i..'BuffCooldown'..j]
        f.Debuffs[j] = _G['UnitFrame'..i..'Debuff'..j]; f.DebuffCooldowns[j] = _G['UnitFrame'..i..'DebuffCooldown'..j]
    end
    f.Picture:setProperty('Image', 'set:CoreMaterial_UnitPortrait'..i..' image:full_image')
    UnitFramesMod.UnitFrames[i] = f
end
function UnitFramesMod.refreshUnitFrame( ufID )
    local f = UnitFramesMod.UnitFrames[ufID]
    if unitExists(f.UnitID) then
        UnitFramesMod.updateName(ufID)
        UnitFramesMod.updateLevel(ufID)
        UnitFramesMod.updateImage(ufID)
        UnitFramesMod.onStatUpdated(nil, f.UnitID, Stat.Health)
        UnitFramesMod.onStatUpdated(nil, f.UnitID, Stat.Focus)
        UnitFramesMod.onUnitEffectsUpdate(nil, f.UnitID)
        f.ContainerWin:show()
    else
        f.ContainerWin:hide()
    end
end
function UnitFramesMod.updateName( ufID )
    local f = UnitFramesMod.UnitFrames[ufID]
    local colors = UnitFramesMod.Colors[unitHostilityToPlayer(f.UnitID)]
    f.NameText:setText(unitName(f.UnitID))
    f.NameText:setProperty('TextColours', string.format('tl:%s tr:%s bl:%s br:%s', colors.Name, colors.Name, colors.Name, colors.Name))
end
function UnitFramesMod.updateLevel( ufID )
    local f = UnitFramesMod.UnitFrames[ufID]
    f.LevelText:setText(unitLevel(f.UnitID))
end
function UnitFramesMod.updateImage( ufID )
    local f = UnitFramesMod.UnitFrames[ufID]
    createCharacterPortrait('CoreMaterial_UnitPortrait'..ufID, 'Portrait', f.UnitID, 1, 0, 128, 128)
    f.Picture:show()
end
function UnitFramesMod.onStatUpdated( win, unitID, statID )
    if UnitFramesMod.TrackedUnits[unitID] == nil then return end
    for _, ufID in pairs(UnitFramesMod.TrackedUnits[unitID]) do
        local f = UnitFramesMod.UnitFrames[ufID]
        local stat = getUnitStat(f.UnitID, statID)
        local colors = UnitFramesMod.Colors[unitHostilityToPlayer(f.UnitID)]
        if stat.id == Stat.Health then
            f.HealthText:setText('H:'..stat.current..'/'..stat.max)
            f.HealthText:setProperty('TextColours', colors.Health)
        else
            f.FocusText:setText('F:'..stat.current..'/'..stat.max)
            f.FocusText:setProperty('TextColours', colors.Focus)
        end
    end
end
function UnitFramesMod.onUnitEffectsUpdate( win, unitID )
    for _, ufID in pairs(UnitFramesMod.TrackedUnits[unitID] or {}) do
        for i = 1, getEffectCount(unitID) do
            local info = getEffectInfo(unitID, i)
            local pct = info.TimeRemaining / info.TotalTime
            UnitFramesMod.UnitFrames[ufID].Buffs[1]:setProperty('Image', info.IconLoc)
        end
    end
end
]]

local variants = { { name = 'model', stock = MODEL } }
local uiDir = os.getenv('SGW_UI_DIR')
local real = uiDir and readFile(uiDir..'/Core/UnitFrames/UnitFrames.lua')
if real then
    variants[#variants + 1] = { name = 'stock', stock = real }
elseif os.getenv('TARGET_FRAME_REQUIRE_REAL') == '1' then
    error('TARGET_FRAME_REQUIRE_REAL=1 but no stock UnitFrames.lua under SGW_UI_DIR')
end

-- Boot a variant; `patched` appends the block. The frame 1 tracks unit 7.
local function boot( v, patched )
    local env = newEnv()
    local function run( text, name )
        local fn = assert(loadstring(text, '='..name))
        setfenv(fn, env.G)
        fn()
    end
    run(v.stock, v.name..' UnitFrames.lua')
    if patched then run(BLOCK, '018 block') end
    local M = env.G.UnitFramesMod
    env.M = M
    env.f = M.UnitFrames[1]
    env.f.InUse, env.f.UnitID, env.f.Name = true, 7, 'TargetFrame'
    M.TrackedUnits[7] = { [1] = 1 }
    env.run = run
    return env
end

local FALLBACK = 'set:CoreWidgets2_2 image:CircleHighlight_64'
local STOCK_IMAGE = 'set:CoreMaterial_UnitPortrait1 image:full_image'

local scenarios = {}
local function scenario( name, fn ) scenarios[#scenarios + 1] = { name = name, fn = fn } end

scenario('K06-1 the portrait call raises: Health and Focus still update, fallback portrait shows', function( v )
    local e = boot(v, true)
    e.world.fail.portrait = true
    e.M.refreshUnitFrame(1)
    eq(e.f.HealthText.text, 'H:90/100', 'health text')
    eq(e.f.FocusText.text, 'F:40/50', 'focus text')
    eq(e.f.Picture.props.Image, FALLBACK, 'fallback portrait')
    eq(e.f.Picture.shown, true, 'picture shown')
    eq(e.f.ContainerWin.shown, true, 'frame shown')
end)

scenario('stock behaviour without the patch: the same raise blanks Health and Focus (NF-02 symptom)', function( v )
    local e = boot(v, false)
    e.world.fail.portrait = true
    local ok = pcall(e.M.refreshUnitFrame, 1)
    eq(ok, false, 'the stock refresh aborts')
    eq(e.f.HealthText.text, '', 'health text stays blank')
    eq(e.f.ContainerWin.shown, false, 'frame never shown')
end)

scenario('the call succeeds: behaviour equals stock', function( v )
    local e = boot(v, true)
    e.M.refreshUnitFrame(1)
    eq(e.f.HealthText.text, 'H:90/100', 'health text')
    eq(e.f.Picture.props.Image, STOCK_IMAGE, 'portrait image untouched')
    eq(e.f.NameText.text, 'Titan', 'name')
    eq(#e.printed, 0, 'nothing logged')
end)

scenario('a later success restores the stock portrait image', function( v )
    local e = boot(v, true)
    e.world.fail.portrait = true
    e.M.refreshUnitFrame(1)
    e.world.fail.portrait = false
    e.M.refreshUnitFrame(1)
    eq(e.f.Picture.props.Image, STOCK_IMAGE, 'restored image')
end)

scenario('the block runs twice: it wraps once', function( v )
    local e = boot(v, true)
    local wrapped = e.M.updateImage
    e.run(BLOCK, '018 block again')
    eq(e.M.updateImage, wrapped, 'updateImage not wrapped a second time')
end)

scenario('a failing name step does not skip Health and Focus', function( v )
    local e = boot(v, true)
    e.world.fail.unitName = true
    e.M.refreshUnitFrame(1)
    eq(e.f.NameText.text, 'TargetFrame', 'name falls back to the frame name')
    eq(e.f.NameText.props.TextColours, 'tl:FF00FF00 tr:FF00FF00 bl:FF00FF00 br:FF00FF00', 'default name colours')
    eq(e.f.HealthText.text, 'H:90/100', 'health text')
    eq(e.f.ContainerWin.shown, true, 'frame shown')
end)

scenario('a failing stat colour step still shows the plain numbers', function( v )
    local e = boot(v, true)
    e.world.units[7].hostility = 99 -- a row Colors has no entry for
    e.M.refreshUnitFrame(1)
    eq(e.f.HealthText.text, 'H:90/100', 'health text')
    eq(e.f.FocusText.text, 'F:40/50', 'focus text')
    eq(e.f.NameText.props.TextColours, 'tl:FF00FF00 tr:FF00FF00 bl:FF00FF00 br:FF00FF00', 'default name colours')
    eq(e.f.ContainerWin.shown, true, 'frame shown')
end)

scenario('a failing effect step still shows the frame', function( v )
    local e = boot(v, true)
    e.world.effects = { { Hidden = false, Beneficial = true } } -- no IconLoc, TimeRemaining
    e.M.refreshUnitFrame(1)
    eq(e.f.ContainerWin.shown, true, 'frame shown')
end)

scenario('the failure goes to Debug:log', function( v )
    local e = boot(v, true)
    e.world.fail.portrait = true
    e.M.refreshUnitFrame(1)
    eq(#e.printed, 1, 'log lines')
    assert(e.printed[1]:find('updateImage', 1, true), 'the line names the step')
end)

scenario('without Debug the failure falls back to print', function( v )
    local e = boot(v, true)
    e.G.Debug = nil
    e.world.fail.portrait = true
    e.M.refreshUnitFrame(1)
    eq(#e.printedByPrint, 1, 'print lines')
end)

scenario('a different error at the same step is logged again', function( v )
    local e = boot(v, true)
    e.world.fail.portrait = 'a'
    e.M.refreshUnitFrame(1)
    e.world.fail.portrait = 'b'
    e.M.refreshUnitFrame(1)
    e.M.refreshUnitFrame(1)
    eq(#e.printed, 2, 'log lines')
end)

scenario('a stat step that raises before any text is set still shows the numbers', function( v )
    local e = boot(v, true)
    e.world.fail.hostility = true
    e.M.refreshUnitFrame(1)
    eq(e.f.HealthText.text, 'H:90/100', 'health text')
    eq(e.f.FocusText.text, 'F:40/50', 'focus text')
    eq(e.f.ContainerWin.shown, true, 'frame shown')
end)
scenario('a failure is logged once per frame and unit', function( v )
    local e = boot(v, true)
    e.world.fail.portrait = true
    e.M.refreshUnitFrame(1); e.M.refreshUnitFrame(1); e.M.refreshUnitFrame(1)
    eq(#e.printed, 1, 'log lines')
end)

--=============================================================================
local failed = 0
for _, v in ipairs(variants) do
    print('variant '..v.name)
    for _, s in ipairs(scenarios) do
        local ok, err = pcall(s.fn, v)
        print('  '..(ok and 'PASS ' or 'FAIL ')..s.name..(ok and '' or ('\n    '..tostring(err))))
        if not ok then failed = failed + 1 end
    end
end
if #variants == 1 then print('stock variant skipped: set SGW_UI_DIR') end
if failed > 0 then print(failed..' failed'); os.exit(1) end
print('all passed')