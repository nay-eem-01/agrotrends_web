import { lazy, type ComponentType } from 'react'
import { Route, Routes } from 'react-router-dom'
import { RequireAuth } from './features/auth/RequireAuth'
import { NotFoundPage } from './features/errors/NotFoundPage'
import { HomePage } from './features/home/HomePage'
import { StoryPage } from './features/story/StoryPage'
import { AppLayout } from './layout/AppLayout'

// Home (the questions) and the story page load with the app (most visits start there); every other page is fetched when first
// opened. The editor (Tiptap) is the largest of them. AppLayout's Suspense shows a skeleton meanwhile.
const page = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })))

const StoriesPage = page(() => import('./features/home/StoriesPage'), 'StoriesPage')
const AdvisorHistoryPage = page(() => import('./features/ai/AdvisorHistoryPage'), 'AdvisorHistoryPage')
const AdvisorPage = page(() => import('./features/ai/AdvisorPage'), 'AdvisorPage')
const AuthorPage = page(() => import('./features/authors/AuthorPage'), 'AuthorPage')
const ForgotPasswordPage = page(() => import('./features/auth/ForgotPasswordPage'), 'ForgotPasswordPage')
const ResetPasswordPage = page(() => import('./features/auth/ResetPasswordPage'), 'ResetPasswordPage')
const SignInPage = page(() => import('./features/auth/SignInPage'), 'SignInPage')
const SignUpPage = page(() => import('./features/auth/SignUpPage'), 'SignUpPage')
const WelcomePage = page(() => import('./features/auth/WelcomePage'), 'WelcomePage')
const VerifyPhonePage = page(() => import('./features/auth/VerifyPhonePage'), 'VerifyPhonePage')
const VerifyEmailPage = page(() => import('./features/auth/VerifyEmailPage'), 'VerifyEmailPage')
const LibraryPage = page(() => import('./features/library/LibraryPage'), 'LibraryPage')
const MyStoriesPage = page(() => import('./features/mystories/MyStoriesPage'), 'MyStoriesPage')
const AskPage = page(() => import('./features/qa/AskPage'), 'AskPage')
const QuestionPage = page(() => import('./features/qa/QuestionPage'), 'QuestionPage')
const QuestionsPage = page(() => import('./features/qa/QuestionsPage'), 'QuestionsPage')
const LinkGooglePage = page(() => import('./features/auth/GoogleSignIn'), 'LinkGooglePage')
const SettingsPage = page(() => import('./features/settings/SettingsPage'), 'SettingsPage')
const SearchPage = page(() => import('./features/search/SearchPage'), 'SearchPage')
const StoryById = page(() => import('./features/story/StoryById'), 'StoryById')
const TagPage = page(() => import('./features/topics/TagPage'), 'TagPage')
const UserPage = page(() => import('./features/users/UserPage'), 'UserPage')
const ExpertApplyPage = page(() => import('./features/experts/ExpertApplyPage'), 'ExpertApplyPage')
const ReviewQueuePage = page(() => import('./features/experts/ReviewQueuePage'), 'ReviewQueuePage')
const NotificationsPage = page(() => import('./features/notifications/NotificationsPage'), 'NotificationsPage')
const TopicsPage = page(() => import('./features/topics/TopicsPage'), 'TopicsPage')
const AdminOverviewPage = page(() => import('./features/admin/AdminOverviewPage'), 'AdminOverviewPage')
const AdminUsersPage = page(() => import('./features/admin/AdminUsersPage'), 'AdminUsersPage')
const AdminUserPage = page(() => import('./features/admin/AdminUserPage'), 'AdminUserPage')
const AdminRolesPage = page(() => import('./features/admin/AdminRolesPage'), 'AdminRolesPage')
const AdminCategoriesPage = page(() => import('./features/admin/AdminCategoriesPage'), 'AdminCategoriesPage')
const AdminExpertsPage = page(() => import('./features/admin/AdminExpertsPage'), 'AdminExpertsPage')
const AdminReportsPage = page(() => import('./features/admin/AdminReportsPage'), 'AdminReportsPage')
const AboutPage = page(() => import('./features/site/AboutPage'), 'AboutPage')
const PrivacyPage = page(() => import('./features/site/PrivacyPage'), 'PrivacyPage')
const UnsubscribedPage = page(() => import('./features/settings/UnsubscribedPage'), 'UnsubscribedPage')
const TermsPage = page(() => import('./features/site/TermsPage'), 'TermsPage')
const EditorPage = page(() => import('./features/editor/EditorPage'), 'EditorPage')

const AdminGrowGuidesPage = page(() => import('./features/guides/AdminGrowGuidesPage'), 'AdminGrowGuidesPage')
const GrowGuidesPage = page(() => import('./features/guides/GrowGuidesPage'), 'GrowGuidesPage')
const GrowGuidePage = page(() => import('./features/guides/GrowGuidePage'), 'GrowGuidePage')
const GrowPlansPage = page(() => import('./features/guides/GrowPlansPage'), 'GrowPlansPage')
const GrowPlanPage = page(() => import('./features/guides/GrowPlansPage'), 'GrowPlanPage')

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/stories" element={<StoriesPage />} />
        <Route path="/stories/:slug" element={<StoryPage />} />
        <Route path="/s/:blogId" element={<StoryById />} />
        <Route path="/authors/:authorId" element={<AuthorPage />} />
        <Route path="/users/:userId" element={<UserPage />} />
        <Route path="/tags/:tagName" element={<TagPage />} />
        <Route path="/advisor" element={<AdvisorPage />} />
        <Route path="/admin" element={<AdminOverviewPage />} />
        <Route path="/admin/users" element={<AdminUsersPage />} />
        <Route path="/admin/users/:userId" element={<AdminUserPage />} />
        <Route path="/admin/roles" element={<AdminRolesPage />} />
        <Route path="/admin/categories" element={<AdminCategoriesPage />} />
        <Route path="/admin/experts" element={<AdminExpertsPage />} />
        <Route path="/admin/reports" element={<AdminReportsPage />} />
        <Route path="/questions" element={<QuestionsPage />} />
        <Route path="/questions/:questionId" element={<QuestionPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/topics" element={<TopicsPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/unsubscribed" element={<UnsubscribedPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/sign-in" element={<SignInPage />} />
        <Route path="/sign-up" element={<SignUpPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/admin/grow-guides" element={<AdminGrowGuidesPage />} />
        <Route path="/admin/grow-guides/:id" element={<AdminGrowGuidesPage />} />
        <Route path="/guides" element={<GrowGuidesPage />} />
        <Route path="/guides/:slug" element={<GrowGuidePage />} />
        <Route path="/me/plans" element={<GrowPlansPage />} />
        <Route path="/me/plans/:id" element={<GrowPlanPage />} />
        <Route element={<RequireAuth />}>
          <Route path="/write" element={<EditorPage />} />
          <Route path="/write/:blogId" element={<EditorPage />} />
          <Route path="/questions/ask" element={<AskPage />} />
          <Route path="/questions/:questionId/edit" element={<AskPage />} />
          <Route path="/advisor/history" element={<AdvisorHistoryPage />} />
          <Route path="/me/stories" element={<MyStoriesPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/link-google" element={<LinkGooglePage />} />
          <Route path="/welcome" element={<WelcomePage />} />
          <Route path="/verify-phone" element={<VerifyPhonePage />} />
          <Route path="/experts/apply" element={<ExpertApplyPage />} />
          <Route path="/review" element={<ReviewQueuePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
