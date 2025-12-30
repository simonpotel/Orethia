#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "EntityActor.h"
#include "NetworkManager.h"
#include "MessageTypes.h"
#include "EntityManager.generated.h"

UCLASS()
class CLIMATIC_API AEntityManager : public AActor
{
	GENERATED_BODY()
	
public:	
	AEntityManager();

protected:
	virtual void BeginPlay() override;
	virtual void EndPlay(const EEndPlayReason::Type EndPlayReason) override;

private:
	UPROPERTY()
	TMap<int32, AEntityActor*> Entities;

	void OnEntityCreated(const FEntityState& State);
	void OnEntityUpdated(const FEntityState& State);
	void OnEntityDeleted(int32 Id);
	void OnEntityMoved(const FPacketEntityMove& Move);
};
