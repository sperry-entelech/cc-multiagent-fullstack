# Phase 3A: Frontend Build (Parallel)

## Objective
Build complete React/Next.js frontend application with authentication, dashboard, and client-specific features based on architecture specifications.

## Context
You are the Frontend Builder agent executing in parallel with Backend and Integration builders. You have complete project structure and technical specifications to build a production-ready client application.

## Input
- **Primary**: `/clients/{client-name}/02-architecture/` (complete architecture specifications)
- **Reference**: `/clients/{client-name}/01-requirements.json` (business requirements)

## Build Specifications

### 1. Core Application Setup
Initialize and configure the frontend application:

**Next.js Configuration**:
```javascript
// next.config.js
module.exports = {
  reactStrictMode: true,
  swcMinify: true,
  env: {
    CUSTOM_KEY: process.env.CUSTOM_KEY,
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.API_BASE_URL}/:path*`,
      },
    ];
  },
};
```

**Tailwind Configuration**:
- Custom color scheme matching client branding
- Responsive breakpoints for mobile-first design
- Custom components and utilities
- Dark mode support (if requested)

**TypeScript Setup**:
- Strict type checking enabled
- Custom types for API responses
- Interface definitions for props
- Utility types for forms and validation

### 2. Authentication System
Build comprehensive authentication flow:

**Login/Registration Pages**:
- Clean, professional forms with validation
- OAuth integration buttons (Google, GitHub, etc.)
- Password reset functionality
- Email verification flow

**Protected Route System**:
```typescript
// components/ProtectedRoute.tsx
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/router';
import { useEffect } from 'react';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading) return <div>Loading...</div>;
  if (!user) return null;
  
  return children;
}
```

**User Context & State Management**:
- React Context for user state
- Custom hooks for authentication
- Automatic token refresh
- Role-based component rendering

### 3. Dashboard & Layout System
Create responsive dashboard interface:

**Main Layout Structure**:
```typescript
// components/Layout.tsx
interface LayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function Layout({ children, title = "Dashboard" }: LayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      <div className="lg:pl-64">
        <Header title={title} />
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
```

**Responsive Sidebar Navigation**:
- Collapsible mobile menu
- Active state indicators
- Role-based menu items
- Client branding integration

**Header Component**:
- Search functionality
- Notifications dropdown
- User profile menu
- Breadcrumb navigation

### 4. Core Business Components
Build client-specific functionality based on requirements:

**Data Tables & Lists**:
- Sortable columns with proper TypeScript types
- Pagination with server-side data loading
- Search and filtering capabilities
- Export functionality (CSV, PDF)
- Bulk actions (select, delete, update)

**Forms & Input Handling**:
- React Hook Form integration with validation
- Reusable form components
- File upload with progress indicators
- Auto-save functionality
- Proper error handling and display

**Charts & Analytics**:
- Chart.js or Recharts integration
- Real-time data updates
- Interactive dashboards
- Export and sharing capabilities
- Responsive chart sizing

### 5. Integration UI Components
Create interfaces for platform integrations:

**Connection Management**:
- OAuth connection flow UI
- Integration status indicators
- Connection testing and validation
- Error state handling
- Reconnection workflows

**Data Sync Interface**:
- Manual sync triggers
- Sync status and progress indicators
- Error logs and resolution
- Data mapping configuration
- Sync scheduling interface

### 6. Mobile Responsiveness
Ensure full mobile compatibility:

**Responsive Design**:
- Mobile-first Tailwind approach
- Touch-friendly interaction areas
- Optimized navigation for small screens
- Progressive Web App capabilities
- Performance optimization for mobile

**Testing Framework**:
```typescript
// __tests__/components/Dashboard.test.tsx
import { render, screen } from '@testing-library/react';
import { Dashboard } from '@/components/Dashboard';

describe('Dashboard', () => {
  it('renders dashboard correctly', () => {
    render(<Dashboard />);
    expect(screen.getByText('Welcome to Dashboard')).toBeInTheDocument();
  });
});
```

## Build Checklist

### Core Functionality
- [ ] Authentication flow complete and tested
- [ ] Dashboard layout responsive and functional
- [ ] All required pages created and connected
- [ ] Form validation working properly
- [ ] API integration endpoints connected
- [ ] Error handling implemented throughout
- [ ] Loading states for all async operations

### UI/UX Standards
- [ ] Consistent design system applied
- [ ] Mobile responsiveness verified
- [ ] Accessibility standards met (WCAG 2.1)
- [ ] Performance optimized (Lighthouse score >90)
- [ ] SEO optimization implemented
- [ ] Browser compatibility tested

### Integration Readiness
- [ ] API client configured for backend communication
- [ ] WebSocket setup for real-time features (if needed)
- [ ] Environment configuration complete
- [ ] Build process optimized for production
- [ ] Error boundaries implemented
- [ ] Logging and analytics integration

## Output Structure
Generate complete frontend application in `/clients/{client-name}/03-build/frontend/`:

```
frontend/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── common/         # Generic components (Button, Input, etc.)
│   │   ├── forms/          # Form-specific components
│   │   ├── charts/         # Data visualization components
│   │   └── layout/         # Layout components (Header, Sidebar)
│   ├── pages/              # Next.js pages
│   │   ├── api/           # API routes (if using Next.js API)
│   │   ├── auth/          # Authentication pages
│   │   ├── dashboard/     # Main application pages
│   │   └── settings/      # Configuration pages
│   ├── hooks/              # Custom React hooks
│   ├── utils/              # Utility functions
│   ├── types/              # TypeScript type definitions
│   ├── contexts/           # React contexts
│   └── styles/             # Global styles and Tailwind config
├── public/                 # Static assets
├── __tests__/              # Test files
├── package.json
├── next.config.js
├── tailwind.config.js
├── tsconfig.json
└── .env.example
```

## Quality Gates
- All components have proper TypeScript types
- Form validation prevents invalid submissions
- Loading states provide good user feedback
- Error handling is comprehensive and user-friendly
- Mobile experience is fully functional
- Performance meets production standards

## Parallel Coordination
While building frontend:
- **Backend Builder** creates API endpoints you'll consume
- **Integration Builder** creates platform connectors you'll display
- Ensure API contracts match your component requirements
- Coordinate real-time features with backend WebSocket implementation

## Error Handling
If architecture specifications are unclear:
1. **Make Reasonable UI Decisions**: Choose standard patterns for unclear areas
2. **Document Assumptions**: Note decisions made for client review
3. **Build Extensible**: Create component structure that can easily accommodate changes
4. **Focus on Core Features**: Implement critical functionality first

## Next Phase Coordination
Upon completion:
- **Frontend Ready**: All components built and tested
- **API Integration Points**: Clearly documented for backend connection
- **Build Artifacts**: Production-ready build created
- **Integration Status**: Ready for Phase 4 deployment coordination

---

**Execution Command**: `claude-code --phase=3a --input=clients/{client-name}/02-architecture/ --output=clients/{client-name}/03-build/frontend/ --parallel`