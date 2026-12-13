import { useScreenSize } from "@/composables/screen";
import { useAuthStore } from "@/stores/auth";
import { useUserStore } from "@/stores/user";
import { CUSTOMER_PORTAL_ROOT } from "@/utils";
import { ROUTES } from "@helpdesk/shared/portalRoutes";
import { createRouter, createWebHistory } from "vue-router";
const { isMobileView } = useScreenSize();

export const LOGIN_PAGE = "/login";

// type the meta fields
declare module "vue-router" {
  interface RouteMeta {
    auth?: boolean;
    agent?: boolean;
    admin?: boolean;
    public?: boolean;
    onSuccessRoute?: string;
    parent?: string;
  }
}

// Pages that render inside the desk chrome.
const portalRoutes = [
  // Agent Portal Routes
  {
    path: "",
    redirect: "/home",
  },
  {
    path: "/home",
    name: "Home",
    component: () => import("@/pages/home/Home.vue"),
  },

  {
    path: "/tickets",
    name: "TicketsAgent",
    component: () => import("@/pages/ticket/Tickets.vue"),
  },
  {
    path: "/tickets/:ticketId",
    name: "TicketAgent",
    component: () =>
      import(`@/pages/ticket/${handleMobileView("TicketAgent")}.vue`),
    props: true,
  },
  {
    path: "/tickets/new/:templateId?",
    name: "TicketAgentNew",
    component: () => import("@/pages/ticket/TicketNew.vue"),
    props: true,
    meta: {
      onSuccessRoute: "TicketAgent",
      parent: "TicketsAgent",
    },
  },
  {
    path: "/notifications",
    name: "Notifications",
    component: () => import("@/pages/MobileNotifications.vue"),
  },
  {
    path: "/kb",
    name: "AgentKnowledgeBase",
    component: () => import("@/pages/knowledge-base/KnowledgeBaseAgent.vue"),
  },
  {
    path: "/search",
    name: "SearchAgent",
    component: () => import("@/pages/SearchAgent.vue"),
    meta: { auth: true },
  },
  {
    path: "/kb/articles/:articleId",
    name: "Article",
    component: () => import("@/pages/knowledge-base/Article.vue"),
    props: true,
  },
  {
    path: "/articles/new/:id",
    name: "NewArticle",
    component: () => import("@/pages/knowledge-base/NewArticle.vue"),
    props: true,
  },
  {
    path: "/customers",
    name: "CustomerList",
    component: () => import("@/pages/customer/Customers.vue"),
  },
  {
    path: "/customers/:id",
    name: "Customer",
    component: () => import("@/pages/customer/Customer.vue"),
    props: true,
  },
  {
    path: "/contacts",
    name: "ContactList",
    component: () => import("@/pages/contact/Contacts.vue"),
  },
  {
    path: "/contacts/:id",
    name: "Contact",
    component: () => import("@/pages/contact/Contact.vue"),
    props: true,
  },
  {
    path: "/agents",
    name: "AgentList",
    redirect: "/tickets",
  },
  {
    path: "/teams",
    name: "Teams",
    redirect: "/tickets",
  },
  {
    path: "/teams/:teamId",
    name: "Team",
    redirect: "/tickets",
  },
  {
    path: "/dashboard",
    name: "Dashboard",
    component: () => import("@/pages/dashboard/Dashboard.vue"),
  },
  // Shown when an installed app provides social sentiment (its `helpdesk_boot` hook sets window.social_sentiment).
  ...(window.social_sentiment
    ? [{ path: "/sentiment", name: "Sentiment", component: () => import("@/pages/sentiment/Sentiment.vue") }]
    : []),
  {
    path: "/call-logs",
    name: "CallLogs",
    component: () => import("@/pages/call-logs/CallLogs.vue"),
  },

  // Additonal routes
  {
    path: "/:pathMatch(.*)*",
    name: "Invalid Page",
    component: () => import("@/pages/InvalidPage.vue"),
  },
];

const routes = [
  {
    path: "/setup",
    name: "Setup",
    component: () => import("@/pages/setup/Setup.vue"),
  },
  {
    path: "/not-authorized",
    name: "Not Authorized",
    component: () => import("@/pages/NotAuthorized.vue"),
  },
  {
    path: "/",
    component: () => import("@/roots/AgentRoot.vue"),
    children: portalRoutes,
  },
];

const handleMobileView = (componentName: string) => {
  return isMobileView.value ? `Mobile${componentName}` : componentName;
};

export const router = createRouter({
  history: createWebHistory("/helpdesk/"),
  routes,
});

router.beforeEach(async (to, _, next) => {
  const authStore = useAuthStore();
  // Refused people skip loading the agent's data, which the server refuses them too.
  if (authStore.isLoggedIn && !window.not_authorized) {
    await authStore.init();
  }

  if (!authStore.isLoggedIn) {
    const redirectURL = to.fullPath !== "/" ? to.fullPath : "";

    window.location.href =
      LOGIN_PAGE +
      (redirectURL ? `?redirect-to=/helpdesk${redirectURL}` : "/helpdesk");
  } else if (window.not_authorized) {
    // an installed app's `helpdesk_boot` hook marks staff without Helpdesk access: no customer portal for them
    if (to.name === "Not Authorized") next();
    else next({ name: "Not Authorized" });
  } else if (to.name === "Not Authorized") {
    next({ name: "Home" });
  } else if (window.contacts_hidden && (to.name === "ContactList" || to.name === "Contact")) {
    next({ name: "Home" });
  } else if (to.name === "TicketAgent" && !authStore.isAgent) {
    window.location.replace(
      CUSTOMER_PORTAL_ROOT + ROUTES.ticket(to.params.ticketId as string)
    );
  } else if (!authStore.hasDeskAccess) {
    window.location.replace(window.customer_home_page);
  } else if (!!window.setup_pending !== (to.name === "Setup")) {
    next({ name: window.setup_pending ? "Setup" : "Home" });
  } else {
    next();
  }
});

router.afterEach(async (to) => {
  if (to.name === "Setup" || to.name === "Not Authorized") return;
  const { users } = useUserStore();
  if (!users?.fetched) {
    await users.fetch();
  }
});
