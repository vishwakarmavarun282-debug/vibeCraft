type Greeting = {
  message: string;
  target: string;
};

const greet = ({ message, target }: Greeting): string => {
  return `${message}, ${target}!`;
};

console.log(greet({ message: "Hello", target: "Plain TypeScript" }));