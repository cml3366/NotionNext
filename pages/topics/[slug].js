import Explore, { getStaticProps as getExploreProps } from '../explore'
import { topics } from '@/lib/culture/catalog'
export default function Topic(props) {
  return <Explore {...props} />
}
Topic.culture = true
export function getStaticPaths() {
  return {
    paths: topics.map(t => ({ params: { slug: t.slug } })),
    fallback: false
  }
}
export async function getStaticProps(context) {
  const result = await getExploreProps(context)
  return {
    ...result,
    props: { ...result.props, selectedTopic: context.params.slug }
  }
}
