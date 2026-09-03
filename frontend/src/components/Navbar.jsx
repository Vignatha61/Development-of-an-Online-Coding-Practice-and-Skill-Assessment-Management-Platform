import {
    useEffect,
    useState,
} from "react";

import {
    Link,
    NavLink,
    useLocation,
    useNavigate,
} from "react-router-dom";

import {
    logout,
} from "../services/authService";

import {
    getCurrentUser,
} from "../services/userService";

import BrandLogo from "./BrandLogo";


// =========================================================
// MAIN NAVIGATION
// =========================================================

const navItems = [
    [
        "home",
        "⌂",
        "Home",
        "/home",
    ],

    [
        "problems",
        "▤",
        "Problems",
        "/problems",
    ],

    [
        "submissions",
        "◷",
        "My Submissions",
        "/submissions",
    ],

    [
        "leaderboard",
        "♛",
        "Leaderboard",
        "/leaderboard",
    ],

    [
        "contests",
        "◈",
        "Contests",
        "/contests",
    ],
];


// =========================================================
// ROLE NORMALIZATION
// =========================================================

function normalizeRole(role) {

    if (!role) {
        return "";
    }

    return String(role)
        .replace(/^ROLE_/i, "")
        .trim()
        .toUpperCase();
}


// =========================================================
// ADMIN CHECK
// =========================================================

function isAdminUser(user) {

    if (!user) {
        return false;
    }

    if (
        normalizeRole(user.role) ===
        "ADMIN"
    ) {
        return true;
    }

    if (Array.isArray(user.roles)) {

        return user.roles.some(
            (role) =>
                normalizeRole(role) ===
                "ADMIN"
        );

    }

    return false;
}


// =========================================================
// NAVBAR
// =========================================================

export default function Navbar() {

    const location =
        useLocation();

    const navigate =
        useNavigate();

    const isHome =
        location.pathname ===
        "/home";


    const [
        mobileOpen,
        setMobileOpen,
    ] = useState(false);


    const [
        user,
        setUser,
    ] = useState(null);


    // =======================================================
    // LOAD CURRENT USER
    // =======================================================

    const loadUser =
        async () => {

            try {

                const response =
                    await getCurrentUser();

                setUser(
                    response.data
                );

            } catch (error) {

                console.error(
                    "Unable to load current user:",
                    error
                );

                setUser(null);

            }

        };


    // =======================================================
    // LOAD USER ON ROUTE CHANGE
    // =======================================================

    useEffect(
        () => {

            let active = true;


            const load =
                async () => {

                    try {

                        const response =
                            await getCurrentUser();


                        if (active) {

                            setUser(
                                response.data
                            );

                        }

                    } catch (error) {

                        if (active) {
                            setUser(null);
                        }

                    }

                };


            load();


            return () => {
                active = false;
            };

        },
        [
            location.pathname,
        ]
    );


    // =======================================================
    // XP UPDATES
    // =======================================================

    useEffect(
        () => {

            const handleXPUpdate =
                () => {
                    loadUser();
                };


            window.addEventListener(
                "xp-updated",
                handleXPUpdate
            );


            return () => {

                window.removeEventListener(
                    "xp-updated",
                    handleXPUpdate
                );

            };

        },
        []
    );


    // =======================================================
    // USER DISPLAY
    // =======================================================

    const displayName =
        user?.fullName ||
        user?.username ||
        user?.name ||
        "Coder";


    const initials =
        displayName
            .trim()
            .charAt(0)
            .toUpperCase() ||
        "C";


    const admin =
        isAdminUser(user);


    // =======================================================
    // XP
    // =======================================================

    const currentXP =
        Number(
            user?.xp ?? 0
        );


    // =======================================================
    // LOGOUT
    // =======================================================

    const handleLogout =
        () => {

            logout();

            setMobileOpen(false);

            navigate(
                "/",
                {
                    replace: true,
                }
            );

        };


    // =======================================================
    // NORMAL NAVIGATION LINKS
    // =======================================================

    const links =
        navItems.map(
            (
                [
                    key,
                    icon,
                    label,
                    path,
                ]
            ) => (

                <NavLink
                    key={key}
                    to={path}
                    className={({ isActive }) =>
                        `side-link ${
                            isActive
                                ? "active"
                                : ""
                        }`
                    }
                    onClick={() =>
                        setMobileOpen(false)
                    }
                >

                    <span>
                        {icon}
                    </span>

                    <span
                        style={{
                            width: "auto",
                        }}
                    >
                        {label}
                    </span>

                </NavLink>

            )
        );


    // =======================================================
    // ADMIN SIDEBAR SECTION
    // =======================================================
    //
    // ADMIN ONLY:
    //
    // Admin Problems
    // User Management
    // Contest Management
    //
    // Existing links are preserved.
    // =======================================================

    const adminSidebar =
        admin ? (

            <div className="admin-sidebar-section">

                {/* =============================================
                    ADMIN PROBLEMS
                ============================================= */}

                <NavLink
                    to="/admin/problems"
                    className={() => {

                        const active =
                            location.pathname.startsWith(
                                "/admin/problems"
                            ) &&
                            !location.pathname.startsWith(
                                "/admin/users"
                            ) &&
                            !location.pathname.startsWith(
                                "/admin/contest-management"
                            );

                        return `side-link ${
                            active
                                ? "active"
                                : ""
                        }`;

                    }}
                    onClick={() =>
                        setMobileOpen(false)
                    }
                >

                    <span>
                        ⚙
                    </span>

                    <span
                        style={{
                            width: "auto",
                        }}
                    >
                        Admin Problems
                    </span>

                </NavLink>


                {/* =============================================
                    USER MANAGEMENT
                ============================================= */}

                <NavLink
                    to="/admin/users"
                    className={() => {

                        const active =
                            location.pathname.startsWith(
                                "/admin/users"
                            );

                        return `side-link ${
                            active
                                ? "active"
                                : ""
                        }`;

                    }}
                    onClick={() =>
                        setMobileOpen(false)
                    }
                >

                    <span>
                        ◇
                    </span>

                    <span
                        style={{
                            width: "auto",
                        }}
                    >
                        User Management
                    </span>

                </NavLink>


                {/* =============================================
                    CONTEST MANAGEMENT
                ============================================= */}

                <NavLink
                    to="/admin/contest-management"
                    className={() => {

                        const active =
                            location.pathname.startsWith(
                                "/admin/contest-management"
                            );

                        return `side-link ${
                            active
                                ? "active"
                                : ""
                        }`;

                    }}
                    onClick={() =>
                        setMobileOpen(false)
                    }
                >

                    <span>
                        ◈
                    </span>

                    <span
                        style={{
                            width: "auto",
                        }}
                    >
                        Contest Management
                    </span>

                </NavLink>

            </div>

        ) : null;


    // =======================================================
    // HOME SIDEBAR
    // =======================================================

    if (isHome) {

        return (
            <>

                {/* =============================================
                    DESKTOP SIDEBAR
                ============================================= */}

                <aside className="sidebar">

                    {/* BRAND */}

                    <Link
                        to="/home"
                        className="sidebar-brand"
                    >
                        <BrandLogo />
                    </Link>


                    {/* WORKSPACE */}

                    <div
                        className="sidebar-section-title"
                    >
                        WORKSPACE
                    </div>


                    <nav
                        className="sidebar-nav"
                    >

                        {links}


                        {/* ADMIN SECTION */}

                        {adminSidebar}

                    </nav>


                    {/* ACCOUNT */}

                    <div
                        className="sidebar-section-title"
                    >
                        ACCOUNT
                    </div>


                    <NavLink
                        to="/profile"
                        className={() =>
                            `side-link ${
                                location.pathname ===
                                "/profile"
                                    ? "active"
                                    : ""
                            }`
                        }
                        onClick={() =>
                            setMobileOpen(false)
                        }
                    >

                        <span>
                            ◉
                        </span>

                        <span
                            style={{
                                width: "auto",
                            }}
                        >
                            My Profile
                        </span>

                    </NavLink>


                    <NavLink
                        to="/certificate"
                        className={() =>
                            `side-link ${
                                location.pathname ===
                                "/certificate"
                                    ? "active"
                                    : ""
                            }`
                        }
                        onClick={() =>
                            setMobileOpen(false)
                        }
                    >

                        <span>
                            ◇
                        </span>

                        <span
                            style={{
                                width: "auto",
                            }}
                        >
                            Certificate
                        </span>

                    </NavLink>


                    {/* USER / LOGOUT */}

                    <div
                        className="sidebar-bottom"
                    >

                        <div
                            className="sidebar-user"
                        >

                            <span
                                className="avatar"
                            >
                                {initials}
                            </span>

                            <div
                                className="user-copy"
                            >

                                <strong>
                                    {displayName}
                                </strong>

                                <small>
                                    {
                                        user?.email ||
                                        ""
                                    }
                                </small>

                            </div>

                        </div>


                        <button
                            type="button"
                            className="logout-button"
                            onClick={
                                handleLogout
                            }
                        >

                            <span>
                                ↪
                            </span>

                            {" "}
                            Sign out

                        </button>

                    </div>

                </aside>


                {/* =============================================
                    MOBILE HOME HEADER
                ============================================= */}

                <div
                    className="mobile-topbar"
                >

                    <Link
                        to="/home"
                    >
                        <BrandLogo
                            compact
                        />
                    </Link>


                    <button
                        type="button"
                        className="icon-button"
                        onClick={() =>
                            setMobileOpen(
                                (value) =>
                                    !value
                            )
                        }
                        aria-label="Toggle navigation"
                        aria-expanded={
                            mobileOpen
                        }
                    >
                        ☰
                    </button>

                </div>


                {/* =============================================
                    MOBILE HOME MENU
                ============================================= */}

                {mobileOpen && (

                    <div
                        className="mobile-menu mobile-menu-fixed"
                    >

                        {links}


                        {admin && (

                            <div
                                className="admin-mobile-section"
                            >

                                {/* ADMIN PROBLEMS */}

                                <NavLink
                                    to="/admin/problems"
                                    className="nav-item"
                                    onClick={() =>
                                        setMobileOpen(
                                            false
                                        )
                                    }
                                >
                                    ⚙ Admin Problems
                                </NavLink>


                                {/* USER MANAGEMENT */}

                                <NavLink
                                    to="/admin/users"
                                    className="nav-item"
                                    onClick={() =>
                                        setMobileOpen(
                                            false
                                        )
                                    }
                                >
                                    ◇ User Management
                                </NavLink>


                                {/* CONTEST MANAGEMENT */}

                                <NavLink
                                    to="/admin/contest-management"
                                    className="nav-item"
                                    onClick={() =>
                                        setMobileOpen(
                                            false
                                        )
                                    }
                                >
                                    ◈ Contest Management
                                </NavLink>

                            </div>

                        )}


                        <NavLink
                            to="/profile"
                            className="nav-item"
                            onClick={() =>
                                setMobileOpen(false)
                            }
                        >
                            ◉ My Profile
                        </NavLink>


                        <NavLink
                            to="/certificate"
                            className="nav-item"
                            onClick={() =>
                                setMobileOpen(false)
                            }
                        >
                            ◇ Certificate
                        </NavLink>


                        <div
                            className="mobile-xp-display"
                        >

                            <span
                                className="xp-icon"
                            >
                                ⚡
                            </span>

                            <span>
                                {currentXP} XP
                            </span>

                        </div>


                        <button
                            type="button"
                            className="nav-item mobile-logout"
                            onClick={
                                handleLogout
                            }
                        >
                            ↪ Sign out
                        </button>

                    </div>

                )}

            </>
        );
    }


    // =======================================================
    // OTHER PAGES TOPBAR
    // =======================================================

    return (

        <header
            className="topbar"
        >

            <div
                className="topbar-inner"
            >

                {/* BRAND */}

                <Link
                    to="/home"
                    className="top-brand"
                >
                    <BrandLogo
                        compact
                    />
                </Link>


                {/* DESKTOP NAVIGATION */}

                <nav
                    className="topnav"
                >

                    {
                        navItems.map(
                            (
                                [
                                    key,
                                    ,
                                    label,
                                    path,
                                ]
                            ) => (

                                <NavLink
                                    key={key}
                                    to={path}
                                    className={({
                                        isActive,
                                    }) =>
                                        `topnav-link ${
                                            isActive
                                                ? "active"
                                                : ""
                                        }`
                                    }
                                >
                                    {label}
                                </NavLink>

                            )
                        )
                    }


                    {/* =========================================
                        ADMIN
                    ========================================= */}

                    {admin && (

                        <>

                            {/* ADMIN PROBLEMS */}

                            <NavLink
                                to="/admin/problems"
                                className={({
                                    isActive,
                                }) =>
                                    `topnav-link ${
                                        isActive
                                            ? "active"
                                            : ""
                                    }`
                                }
                            >
                                Admin
                            </NavLink>


                            {/* USERS */}

                            <NavLink
                                to="/admin/users"
                                className={({
                                    isActive,
                                }) =>
                                    `topnav-link ${
                                        isActive
                                            ? "active"
                                            : ""
                                    }`
                                }
                            >
                                Users
                            </NavLink>


                            {/* CONTEST MANAGEMENT */}

                            <NavLink
                                to="/admin/contest-management"
                                className={({
                                    isActive,
                                }) =>
                                    `topnav-link ${
                                        isActive
                                            ? "active"
                                            : ""
                                    }`
                                }
                            >
                                Contest Management
                            </NavLink>

                        </>

                    )}

                </nav>


                {/* RIGHT SIDE */}

                <div
                    className="topbar-actions"
                >

                    <div
                        className="xp-display"
                        title={
                            `${currentXP} XP available`
                        }
                    >

                        <span
                            className="xp-icon"
                        >
                            ⚡
                        </span>

                        <span
                            className="xp-value"
                        >
                            {currentXP}
                        </span>

                        <span
                            className="xp-label"
                        >
                            XP
                        </span>

                    </div>


                    <NavLink
                        to="/certificate"
                        className="header-action"
                    >
                        Certificate
                    </NavLink>


                    <NavLink
                        to="/profile"
                        className="top-profile"
                    >

                        <span
                            className="avatar small"
                        >
                            {initials}
                        </span>

                        <span>
                            {displayName}
                        </span>

                    </NavLink>


                    <button
                        type="button"
                        className="icon-button"
                        onClick={
                            handleLogout
                        }
                        title="Sign out"
                    >
                        ↪
                    </button>


                    <button
                        type="button"
                        className="mobile-menu-button icon-button"
                        onClick={() =>
                            setMobileOpen(
                                (value) =>
                                    !value
                            )
                        }
                        aria-label="Toggle navigation menu"
                        aria-expanded={
                            mobileOpen
                        }
                    >
                        ☰
                    </button>

                </div>

            </div>


            {/* =============================================
                MOBILE MENU
            ============================================= */}

            {mobileOpen && (

                <div
                    className="mobile-menu"
                >

                    {links}


                    {admin && (

                        <div
                            className="admin-mobile-section"
                        >

                            {/* ADMIN PROBLEMS */}

                            <NavLink
                                to="/admin/problems"
                                onClick={() =>
                                    setMobileOpen(
                                        false
                                    )
                                }
                                className="nav-item"
                            >
                                ⚙ Admin Problems
                            </NavLink>


                            {/* USER MANAGEMENT */}

                            <NavLink
                                to="/admin/users"
                                onClick={() =>
                                    setMobileOpen(
                                        false
                                    )
                                }
                                className="nav-item"
                            >
                                ◇ User Management
                            </NavLink>


                            {/* CONTEST MANAGEMENT */}

                            <NavLink
                                to="/admin/contest-management"
                                onClick={() =>
                                    setMobileOpen(
                                        false
                                    )
                                }
                                className="nav-item"
                            >
                                ◈ Contest Management
                            </NavLink>

                        </div>

                    )}


                    <NavLink
                        to="/profile"
                        onClick={() =>
                            setMobileOpen(false)
                        }
                        className="nav-item"
                    >
                        ◉ My Profile
                    </NavLink>


                    <NavLink
                        to="/certificate"
                        onClick={() =>
                            setMobileOpen(false)
                        }
                        className="nav-item"
                    >
                        ◇ Certificate
                    </NavLink>


                    <div
                        className="mobile-xp-display"
                    >

                        <span
                            className="xp-icon"
                        >
                            ⚡
                        </span>

                        <span>
                            {currentXP} XP
                        </span>

                    </div>


                    <button
                        type="button"
                        className="nav-item mobile-logout"
                        onClick={
                            handleLogout
                        }
                    >
                        ↪ Sign out
                    </button>

                </div>

            )}

        </header>

    );
}