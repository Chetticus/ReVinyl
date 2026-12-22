import HeroAboutExperience from '@/components/home/vinyl/HeroAboutExperience';
import CollectionSection from '@/components/home/vinyl/CollectionSection';
import NewsletterSection from '@/components/home/vinyl/NewsletterSection';
import ReviewerSection from '@/components/home/vinyl/ReviewerSection';
import StorySection from '@/components/home/vinyl/StorySection';
import ValueSection from '@/components/home/vinyl/ValueSection';

async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <div className='vinyl-striped-bg overflow-x-clip'>
      <HeroAboutExperience locale={locale === 'en' ? 'en' : 'vi'} />
      <CollectionSection />
      <StorySection />
      <ValueSection />
      <ReviewerSection />
      <NewsletterSection />
    </div>
  );
}

export default HomePage;
