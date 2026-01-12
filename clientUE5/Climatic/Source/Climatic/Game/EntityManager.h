// gestionnaire des entités du jeu
// reçoit les events du network et crée/met à jour/supprime les actors

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Game/EntityActor.h"
#include "Network/NetworkManager.h"
#include "Network/MessageTypes.h"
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
	// map des entités par id
	UPROPERTY()
	TMap<int32, AEntityActor*> Entities;

	// handlers des events réseau
	void OnEntityCreated(const FEntityState& State);
	void OnEntityUpdated(const FEntityState& State);
	void OnEntityDeleted(int32 Id);
	void OnEntityMoved(const FPacketEntityMove& Move);
};
