
import { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import config from './config'
import React from "react";
import { generatePrimaryPalette } from '../theme/Theme';



export const CustomizerContext = createContext(undefined);


export const CustomizerContextProvider = ({ children }) => {

    const [activeDir, setActiveDir] = useState(() => {
        return localStorage.getItem('activeDir') || config.activeDir;
    });
    const [activeMode, setActiveMode] = useState(() => {
        return localStorage.getItem('activeMode') || config.activeMode;
    });
    const [activeTheme, setActiveTheme] = useState(() => {
        return localStorage.getItem('activeTheme') || config.activeTheme;
    });
    const [activeLayout, setActiveLayout] = useState(() => {
        return localStorage.getItem('activeLayout') || config.activeLayout;
    });
    const [isCardShadow, setIsCardShadow] = useState(() => {
        const saved = localStorage.getItem('isCardShadow');
        return saved !== null ? JSON.parse(saved) : config.isCardShadow;
    });
    const [isLayout, setIsLayout] = useState(() => {
        return localStorage.getItem('isLayout') || config.isLayout;
    });
    const [isBorderRadius, setIsBorderRadius] = useState(() => {
        const saved = localStorage.getItem('isBorderRadius');
        return saved !== null ? JSON.parse(saved) : config.isBorderRadius;
    });
    const [isCollapse, setIsCollapse] = useState(() => {
        return localStorage.getItem('isCollapse') || config.isCollapse;
    });
    const [isLanguage, setIsLanguage] = useState(() => {
        return localStorage.getItem('isLanguage') || config.isLanguage;
    });
    const [isSidebarHover, setIsSidebarHover] = useState(false);
    const [isMobileSidebar, setIsMobileSidebar] = useState(false);
    const [primaryColor, setPrimaryColor] = useState(() => {
        return localStorage.getItem('primaryColor') || null;
    });
    // Per-school Header background override — independent of primaryColor
    // (which is itself already resolved on the backend to the school's own
    // chosen color if it set one, else the agent's). Sidebar/body are
    // deliberately not colorable: only the header background and the
    // site-wide primary accent (buttons/tabs, via primaryColor/theme.palette.primary)
    // are ever overridden per school.
    const [schoolColors, setSchoolColors] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('schoolColors')) || { header: null };
        } catch {
            return { header: null };
        }
    });

    // Wrapper functions to save to localStorage when values change
    const setActiveDirWithPersist = useCallback((value) => {
        setActiveDir(value);
        localStorage.setItem('activeDir', value);
    }, []);

    const setActiveModeWithPersist = useCallback((value) => {
        setActiveMode(value);
        localStorage.setItem('activeMode', value);
    }, []);

    const setActiveThemeWithPersist = useCallback((value) => {
        setActiveTheme(value);
        localStorage.setItem('activeTheme', value);
    }, []);

    const setActiveLayoutWithPersist = useCallback((value) => {
        setActiveLayout(value);
        localStorage.setItem('activeLayout', value);
    }, []);

    const setIsCardShadowWithPersist = useCallback((value) => {
        setIsCardShadow(value);
        localStorage.setItem('isCardShadow', JSON.stringify(value));
    }, []);

    const setIsLayoutWithPersist = useCallback((value) => {
        setIsLayout(value);
        localStorage.setItem('isLayout', value);
    }, []);

    const setIsBorderRadiusWithPersist = useCallback((value) => {
        setIsBorderRadius(value);
        localStorage.setItem('isBorderRadius', JSON.stringify(value));
    }, []);

    const setIsCollapseWithPersist = useCallback((value) => {
        setIsCollapse(value);
        localStorage.setItem('isCollapse', value);
    }, []);

    const setIsLanguageWithPersist = useCallback((value) => {
        setIsLanguage(value);
        localStorage.setItem('isLanguage', value);
    }, []);

    const setPrimaryColorWithPersist = useCallback((value) => {
        setPrimaryColor(value);
        if (value) {
            localStorage.setItem('primaryColor', value);
        } else {
            localStorage.removeItem('primaryColor');
        }
    }, []);

    const setSchoolColorsWithPersist = useCallback((value) => {
        const next = { header: null, ...value };
        setSchoolColors(next);
        localStorage.setItem('schoolColors', JSON.stringify(next));
    }, []);
    // One computed {main, contrastText} palette for the header region,
    // re-derived whenever the picked color or light/dark mode changes — the
    // single source of truth both the CSS vars below AND any component
    // (header icons) that needs the color as a plain JS value read from.
    const schoolPalettes = useMemo(
        () => ({
            header: schoolColors.header ? generatePrimaryPalette(schoolColors.header, activeMode) : null,
        }),
        [schoolColors, activeMode]
    );

    // Set attributes immediately
    useEffect(() => {
        document.documentElement.setAttribute("class", activeMode);
        document.documentElement.setAttribute("dir", activeDir);
        document.documentElement.setAttribute('data-color-theme', activeTheme);
        document.documentElement.setAttribute("data-layout", activeLayout);
        document.documentElement.setAttribute("data-boxed-layout", isLayout);
        document.documentElement.setAttribute("data-sidebar-type", isCollapse);

        // Set CSS custom property for primary color (used by spinner, etc.)
        if (primaryColor) {
            document.documentElement.style.setProperty('--primary-color', primaryColor);
        } else {
            document.documentElement.style.removeProperty('--primary-color');
        }

        // Header background + auto-computed (WCAG) readable text color,
        // independent of the primary accent color above. Also exposed as a
        // plain JS value via schoolPalettes.header for any component that
        // can't rely on inherited CSS `color` alone.
        const headerPalette = schoolPalettes.header;
        if (headerPalette) {
            document.documentElement.style.setProperty('--header-bg', headerPalette.main);
            document.documentElement.style.setProperty('--header-text', headerPalette.contrastText);
        } else {
            document.documentElement.style.removeProperty('--header-bg');
            document.documentElement.style.removeProperty('--header-text');
        }

    }, [activeMode, activeDir, activeTheme, activeLayout, isLayout, isCollapse, primaryColor, schoolColors]);

    const contextValue = useMemo(
        () => ({
            activeDir,
            setActiveDir: setActiveDirWithPersist,
            activeMode,
            setActiveMode: setActiveModeWithPersist,
            activeTheme,
            setActiveTheme: setActiveThemeWithPersist,
            activeLayout,
            setActiveLayout: setActiveLayoutWithPersist,
            isCardShadow,
            setIsCardShadow: setIsCardShadowWithPersist,
            isLayout,
            setIsLayout: setIsLayoutWithPersist,
            isBorderRadius,
            setIsBorderRadius: setIsBorderRadiusWithPersist,
            isCollapse,
            setIsCollapse: setIsCollapseWithPersist,
            isLanguage,
            setIsLanguage: setIsLanguageWithPersist,
            isSidebarHover,
            setIsSidebarHover,
            isMobileSidebar,
            setIsMobileSidebar,
            primaryColor,
            setPrimaryColor: setPrimaryColorWithPersist,
            schoolColors,
            setSchoolColors: setSchoolColorsWithPersist,
            schoolPalettes,
        }),
        [
            activeDir,
            setActiveDirWithPersist,
            activeMode,
            setActiveModeWithPersist,
            activeTheme,
            setActiveThemeWithPersist,
            activeLayout,
            setActiveLayoutWithPersist,
            isCardShadow,
            setIsCardShadowWithPersist,
            isLayout,
            setIsLayoutWithPersist,
            isBorderRadius,
            setIsBorderRadiusWithPersist,
            isCollapse,
            setIsCollapseWithPersist,
            isLanguage,
            setIsLanguageWithPersist,
            isSidebarHover,
            isMobileSidebar,
            primaryColor,
            setPrimaryColorWithPersist,
            schoolColors,
            setSchoolColorsWithPersist,
            schoolPalettes,
        ]
    );

    return (
        <CustomizerContext.Provider value={contextValue}>
            {children}
        </CustomizerContext.Provider>
    );
};

