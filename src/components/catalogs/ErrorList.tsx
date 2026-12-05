import { Feedback } from "@/components/Controls";

export function ErrorList({ title, errors }: { title: string; errors: string[] }) {
  return (
    <div className="mt-3">
      <Feedback kind="wrong">
        <p className="font-semibold">{title}</p>
        <ul className="list-disc pl-5 mt-1 text-[15px]">
          {errors.map((error, i) => (
            <li key={i}>{error}</li>
          ))}
        </ul>
      </Feedback>
    </div>
  );
}
