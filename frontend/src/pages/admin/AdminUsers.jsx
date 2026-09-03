import {
    useEffect,
    useState,
} from "react";

import Navbar from "../../components/Navbar";
import "./AdminUsers.css";
import {
    getAdminUsers,
    updateUserRole,
    deleteUser,
} from "../../services/adminUserService";


// =========================================================
// COMPONENT
// =========================================================

export default function AdminUsers() {

    const [
        users,
        setUsers,
    ] = useState([]);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        error,
        setError,
    ] = useState("");

    const [
        message,
        setMessage,
    ] = useState("");

    const [
        search,
        setSearch,
    ] = useState("");


    // =========================================================
    // LOAD USERS
    // =========================================================

    const loadUsers = async () => {

        try {

            setLoading(true);
            setError("");

            const response =
                await getAdminUsers();

            const data =
                Array.isArray(
                    response?.data
                )
                    ? response.data
                    : [];

            setUsers(data);

        } catch (err) {

            console.error(
                "Unable to load users:",
                err
            );

            setUsers([]);

            setError(
                err?.response?.data?.message ||
                "Unable to load users."
            );

        } finally {

            setLoading(false);

        }
    };


    useEffect(() => {

        loadUsers();

    }, []);


    // =========================================================
    // MAKE USER ADMIN / REMOVE ADMIN
    // =========================================================

    const handleRoleChange = async (
        user
    ) => {

        const newRole =
            String(
                user.role || ""
            ).toUpperCase() === "ADMIN"
                ? "USER"
                : "ADMIN";


        const action =
            newRole === "ADMIN"
                ? "make this user an admin"
                : "remove admin access from this user";


        const confirmed =
            window.confirm(
                `Are you sure you want to ${action} "${user.username}"?`
            );


        if (!confirmed) {
            return;
        }


        try {

            setError("");
            setMessage("");

            await updateUserRole(
                user.id,
                newRole
            );

            setMessage(
                newRole === "ADMIN"
                    ? `${user.username} is now an administrator.`
                    : `${user.username} is no longer an administrator.`
            );

            await loadUsers();

        } catch (err) {

            console.error(
                "Unable to update user role:",
                err
            );

            setError(
                err?.response?.data?.message ||
                "Unable to update user role."
            );
        }
    };


    // =========================================================
    // DELETE USER
    // =========================================================

    const handleDeleteUser = async (
        user
    ) => {

        const confirmed =
            window.confirm(
                `Are you sure you want to permanently delete "${user.username}"? This action cannot be undone.`
            );


        if (!confirmed) {
            return;
        }


        try {

            setError("");
            setMessage("");

            await deleteUser(
                user.id
            );

            setMessage(
                `${user.username} was deleted successfully.`
            );

            await loadUsers();

        } catch (err) {

            console.error(
                "Unable to delete user:",
                err
            );

            setError(
                err?.response?.data?.message ||
                "Unable to delete user."
            );
        }
    };


    // =========================================================
    // FILTER
    // =========================================================

    const filteredUsers =
        users.filter(
            (
                user
            ) => {

                const query =
                    search
                        .trim()
                        .toLowerCase();

                if (!query) {
                    return true;
                }

                return (
                    String(
                        user.username || ""
                    )
                        .toLowerCase()
                        .includes(query) ||

                    String(
                        user.email || ""
                    )
                        .toLowerCase()
                        .includes(query) ||

                    String(
                        user.fullName || ""
                    )
                        .toLowerCase()
                        .includes(query)
                );
            }
        );


    // =========================================================
    // RENDER
    // =========================================================

    return (
        <div className="app-shell">

            <Navbar />

            <main className="main-content">

                <div className="content-container">


                    {/* =================================================
                        PAGE HEADER
                    ================================================= */}

                    <div className="page-heading">

                        <div>

                            <span className="eyebrow">
                                ADMINISTRATION
                            </span>

                            <h1>
                                User Management
                            </h1>

                            <p>
                                Manage users and administrator access.
                            </p>

                        </div>


                        <div className="library-counter">

                            <strong>
                                {users.length}
                            </strong>

                            <span>
                                users
                            </span>

                        </div>

                    </div>


                    {/* =================================================
                        SEARCH
                    ================================================= */}

                    <div className="filter-panel">

                        <div className="search-field">

                            <span>
                                ⌕
                            </span>

                            <input
                                value={
                                    search
                                }
                                onChange={
                                    (event) =>
                                        setSearch(
                                            event.target.value
                                        )
                                }
                                placeholder="Search username, email or name..."
                            />

                        </div>

                    </div>


                    {/* =================================================
                        MESSAGES
                    ================================================= */}

                    {message && (
                        <div className="alert success">
                            {message}
                        </div>
                    )}


                    {error && (
                        <div className="alert error">
                            {error}
                        </div>
                    )}


                    {/* =================================================
                        LOADING
                    ================================================= */}

                    {loading ? (

                        <div className="loading-box large">
                            Loading users...
                        </div>

                    ) : filteredUsers.length === 0 ? (

                        <div className="empty-state">

                            <div>
                                👥
                            </div>

                            <h2>
                                No users found
                            </h2>

                            <p>
                                There are no users matching your search.
                            </p>

                        </div>

                    ) : (

                        <div className="problems-table">


                            {/* =================================================
                                TABLE HEADER
                            ================================================= */}

                            <div
                                className="problem-grid-header"
                                style={{
                                    gridTemplateColumns:
                                        "70px minmax(180px, 1.5fr) minmax(200px, 1.5fr) 120px 220px",
                                    columnGap:
                                        "24px",
                                }}
                            >

                                <span>
                                    ID
                                </span>

                                <span>
                                    User
                                </span>

                                <span>
                                    Email
                                </span>

                                <span>
                                    Role
                                </span>

                                <span>
                                    Actions
                                </span>

                            </div>


                            {/* =================================================
                                USERS
                            ================================================= */}

                            {filteredUsers.map(
                                (
                                    user
                                ) => {

                                    const isAdmin =
                                        String(
                                            user.role || ""
                                        ).toUpperCase() ===
                                        "ADMIN";


                                    return (

                                        <div
                                            key={
                                                user.id
                                            }
                                            className="problem-grid-row"
                                            style={{
                                                gridTemplateColumns:
                                                    "70px minmax(180px, 1.5fr) minmax(200px, 1.5fr) 120px 220px",
                                                columnGap:
                                                    "24px",
                                            }}
                                        >

                                            {/* ID */}

                                            <span>
                                                #{user.id}
                                            </span>


                                            {/* USER */}

                                            <span className="problem-title-cell">

                                                <strong>
                                                    {
                                                        user.username
                                                    }
                                                </strong>

                                                {user.fullName && (
                                                    <small>
                                                        {
                                                            user.fullName
                                                        }
                                                    </small>
                                                )}

                                            </span>


                                            {/* EMAIL */}

                                            <span>
                                                {
                                                    user.email
                                                }
                                            </span>


                                            {/* ROLE */}

                                            <span>

                                                <span
                                                    className={
                                                        isAdmin
                                                            ? "status-badge accepted"
                                                            : "status-badge"
                                                    }
                                                >

                                                    {
                                                        isAdmin
                                                            ? "ADMIN"
                                                            : "USER"
                                                    }

                                                </span>

                                            </span>


                                            {/* ACTIONS */}

                                            <span
                                                style={{
                                                    display:
                                                        "flex",
                                                    alignItems:
                                                        "center",
                                                    gap:
                                                        "10px",
                                                    flexWrap:
                                                        "nowrap",
                                                }}
                                            >

                                                <button
                                                    type="button"
                                                    className="secondary-button"
                                                    onClick={() =>
                                                        handleRoleChange(
                                                            user
                                                        )
                                                    }
                                                >

                                                    {
                                                        isAdmin
                                                            ? "Remove Admin"
                                                            : "Make Admin"
                                                    }

                                                </button>


                                                <button
                                                    type="button"
                                                    className="secondary-button"
                                                    onClick={() =>
                                                        handleDeleteUser(
                                                            user
                                                        )
                                                    }
                                                >
                                                    Delete User
                                                </button>

                                            </span>

                                        </div>

                                    );

                                }
                            )}

                        </div>

                    )}

                </div>

            </main>

        </div>
    );
}