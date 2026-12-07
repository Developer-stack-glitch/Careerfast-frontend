'use client';
import dynamic from 'next/dynamic';
import CandidateProfileSkeleton from '@/Profile/CandidateProfileSkeleton';

const PageComponent = dynamic(() => import('@/Profile/AdminProfile'), {
  ssr: false,
  loading: () => <CandidateProfileSkeleton />,
});

export default function Page() {
  return <PageComponent />;
}
