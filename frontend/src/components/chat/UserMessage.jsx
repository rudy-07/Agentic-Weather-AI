export function UserMessage({ message }) {
  return (
    <article className="user-message" aria-label="Your message">
      <div className="user-message__bubble">
        <p className="user-message__text">{message.content}</p>
      </div>
    </article>
  );
}
