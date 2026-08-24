import { useEffect, useRef } from "react";

function TurnNotification({ queue }) {
  const notifiedToken = useRef(null);

  useEffect(() => {
    if (!queue) {
      return;
    }

    const currentToken = Number(queue.current_token);
    const myToken = Number(queue.token);

    if (!myToken || !currentToken) {
      return;
    }

    // Not user's turn yet
    if (currentToken < myToken) {
      return;
    }

    // Already notified for this token
    if (notifiedToken.current === myToken) {
      return;
    }

    notifiedToken.current = myToken;

    // Browser notification
    if ("Notification" in window) {
      const showNotification = () => {
        new Notification("LifeQueue - It's Your Turn!", {
          body: `Token #${myToken} is now being served at ${queue.name}.`,
        });
      };

      if (Notification.permission === "granted") {
        showNotification();
      } else if (Notification.permission !== "denied") {
        Notification.requestPermission().then((permission) => {
          if (permission === "granted") {
            showNotification();
          }
        });
      }
    }

    // Simple alert
    alert(
      `🎉 It's your turn!\n\nToken #${myToken} is now being served at ${queue.name}.`
    );
  }, [queue]);

  return null;
}

export default TurnNotification;