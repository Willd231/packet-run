import {Link} from 'react-router';

// `count` is undefined while the manifest loads, 0 when there's no bank yet.
export default function TopicCard({topic, count}) {
  return (
    <Link to={`/topic/${topic.id}`} className="card topic-card">
      <h3>{topic.title}</h3>
      <span className="subtle small">{topic.subtitle}</span>
      <span className="card-foot small">
        {count === undefined ? '\u00a0' : count === 0 ? 'No questions yet' : `${count.toLocaleString()} questions`}
      </span>
    </Link>
  );
}
