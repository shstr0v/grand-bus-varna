from dataclasses import dataclass

from app.domain.common.value_object import UID


class BookmarkId(UID):
    pass


@dataclass(frozen=True)
class TargetId:
    value: str

    def __post_init__(self) -> None:
        normalized = self.value.strip()
        if not 1 <= len(normalized) <= 128:
            raise ValueError("Идентификаторът трябва да съдържа от 1 до 128 знака.")
        object.__setattr__(self, "value", normalized)
