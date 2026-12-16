import {Link} from 'react-router';

// One topic in a grid. `count` is undefined while the manifest loads, 0 when there's no bank yet.
export default function TopicCard({topic, count}) {
  return (
    <Link to={`/topic/${topic.id}`} className="card topic-card">
      <span className="eyebrow">{topic.category}</span>
      <h3>{topic.title}</h3>
      <p className="subtle">{topic.subtitle}</p>
      <p className="blurb">{topic.blurb}</p>
      <span className="card-foot">
        {count === undefined ? <span className="shimmer" aria-hidden="true" />
          : count === 0 ? 'Questions coming soon'
          : `${count.toLocaleString()} questions`}
      </span>
    </Link>
  );
}
