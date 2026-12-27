import PageContainer from '@/components/container/PageContainer';
import Breadcrumb from '@/layouts/landlord/shared/breadcrumb/Breadcrumb';
import StudentDossierView from './components/StudentDossierView';

const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Result Manager' }, { title: 'Student Result' }];

const StudentDossierPage = () => (
  <PageContainer title="Student Result" description="View and print one student's result">
    <Breadcrumb title="Student Result" subtitle="View and print this student's result" items={BCrumb} />
    <StudentDossierView />
  </PageContainer>
);

export default StudentDossierPage;
