--=============================================================================
-- Cimmeria client patch 018-nm-target-frame-pcall. Cimmeria code, not CME's.
--
-- Appended after the stock UnitFrames.lua. refreshUnitFrame calls its steps
-- in a row with no pcall, so one Lua error in the name, portrait or effects
-- step skips every later step, including Health, Focus and the final show().
-- This block wraps four steps so an error is caught, the rest of the refresh
-- still runs, and the portrait shows a stock placeholder instead of nothing.
--
-- It catches Lua errors only. A portrait that the native draws blank or badly
-- framed without raising is not touched.
--
-- Wrapped once: the guard flag stops a second run from wrapping the wrappers.
--=============================================================================
if UnitFramesMod and not UnitFramesMod.__nmPcallWrapped then
    UnitFramesMod.__nmPcallWrapped = true

    local FALLBACK_IMAGE = "set:CoreWidgets2_2 image:CircleHighlight_64"
    local reported = {}

    -- Once per step, frame and unit, so a failing refresh does not spam.
    local function report( step, ufID, err )
        local frame = UnitFramesMod.UnitFrames and UnitFramesMod.UnitFrames[ufID]
        local key = tostring(step)..":"..tostring(ufID)..":"..tostring(frame and frame.UnitID)..":"..tostring(err)
        if reported[key] then return end
        reported[key] = true
        local line = "[cimmeria] nm target frame: "..step.." failed for unit frame "..tostring(ufID)..": "..tostring(err)
        if not pcall(function() Debug:log(line) end) then pcall(print, line) end
    end

    local stockUpdateImage = UnitFramesMod.updateImage
    function UnitFramesMod.updateImage( ufID )
        local ok, err = pcall(stockUpdateImage, ufID)
        local frame = UnitFramesMod.UnitFrames[ufID]
        if not frame then return end
        if not ok then
            report("updateImage", ufID, err)
            frame.__nmFallbackPicture = true
            pcall(function()
                frame.Picture:setProperty("Image", FALLBACK_IMAGE)
                frame.Picture:show()
            end)
        elseif frame.__nmFallbackPicture then
            frame.__nmFallbackPicture = nil
            pcall(function()
                frame.Picture:setProperty("Image", "set:CoreMaterial_UnitPortrait"..ufID.." image:full_image")
            end)
        end
    end

    local stockUpdateName = UnitFramesMod.updateName
    function UnitFramesMod.updateName( ufID )
        local ok, err = pcall(stockUpdateName, ufID)
        if ok then return end
        report("updateName", ufID, err)
        pcall(function()
            local frame = UnitFramesMod.UnitFrames[ufID]
            frame.NameText:setText(frame.Name)
            local c = UnitFramesMod.Colors[AggressionLevel.Default].Name
            frame.NameText:setProperty("TextColours", string.format("tl:%s tr:%s bl:%s br:%s", c, c, c, c))
        end)
    end

    local stockOnStatUpdated = UnitFramesMod.onStatUpdated
    function UnitFramesMod.onStatUpdated( win, unitID, statID )
        local ok, err = pcall(stockOnStatUpdated, win, unitID, statID)
        if ok then return end
        report("onStatUpdated", tostring(unitID), err)
        -- The stock step failed part way (a colour row the client has no
        -- entry for); show the plain numbers without the colour step.
        pcall(function()
            for _, ufID in pairs(UnitFramesMod.TrackedUnits[unitID] or {}) do
                local frame = UnitFramesMod.UnitFrames[ufID]
                local stat = getUnitStat(frame.UnitID, statID)
                if stat.id == Stat.Health then
                    frame.HealthText:setText("H:"..stat.current.."/"..stat.max)
                elseif stat.id == Stat.Focus then
                    frame.FocusText:setText("F:"..stat.current.."/"..stat.max)
                end
            end
        end)
    end

    local stockOnUnitEffectsUpdate = UnitFramesMod.onUnitEffectsUpdate
    function UnitFramesMod.onUnitEffectsUpdate( win, unitID )
        local ok, err = pcall(stockOnUnitEffectsUpdate, win, unitID)
        if not ok then report("onUnitEffectsUpdate", tostring(unitID), err) end
    end
end
